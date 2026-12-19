// Package plugin implements the CLIProxyAPI plugin RPC dispatch for usage-audit.
// All exported symbols in this package are called from main.go.
package plugin

import (
	"crypto/sha256"
	_ "embed"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"time"
	// Embed the IANA tz database so time.LoadLocation works on hosts without
	// system zoneinfo (minimal containers, Windows, etc.).
	_ "time/tzdata"

	"github.com/dohwi/cliproxyapi-plugin-usage-audit/internal/queue"
	"github.com/dohwi/cliproxyapi-plugin-usage-audit/internal/store"
	"github.com/router-for-me/CLIProxyAPI/v8/sdk/pluginabi"
	"github.com/router-for-me/CLIProxyAPI/v8/sdk/pluginapi"
)

// ----------------------------------------------------------------------------
// Plugin metadata
// ----------------------------------------------------------------------------

const (
	pluginName    = "usage-audit"
	pluginVersion = "0.7.14"
	pluginAuthor  = "dohwi"
	// pluginRepoURL is this plugin's own public repository, shown by the host and the plugin store.
	pluginRepoURL = "https://github.com/dohwi/cliproxyapi-plugin-usage-audit"
)

// defaultDataDir returns the per-user, OS-appropriate data directory used when
// USAGE_AUDIT_DATA_DIR is not set (for example ~/.config/cliproxyapi/usage-audit
// on Linux, ~/Library/Application Support/... on macOS, %AppData%\... on Windows).
// It returns "" when the platform has no usable per-user directory; the plugin
// then runs without storage instead of writing to a shared location.
func defaultDataDir() string {
	base, err := os.UserConfigDir()
	if err != nil || strings.TrimSpace(base) == "" {
		return ""
	}
	return filepath.Join(base, "cliproxyapi", "usage-audit")
}

// Font assets are embedded in the plugin binary and returned as raw bytes via
// the binary-safe ManagementResponse Body field. The host's resource protocol
// transports Body as base64 in the RPC envelope, then writes its original bytes
// to HTTP; this avoids a CDN and does not rely on a text response envelope.
//
//go:embed assets/fonts/manrope-variable.woff2
var manropeVariableWOFF2 []byte

//go:embed assets/fonts/suit-regular.woff2
var suitRegularWOFF2 []byte

//go:embed assets/fonts/suit-semibold.woff2
var suitSemiboldWOFF2 []byte

// ----------------------------------------------------------------------------
// Global state — replaced atomically on each plugin.register call.
// stateMu guards read/write of the state pointer.
// ----------------------------------------------------------------------------

var (
	stateMu sync.RWMutex
	state   *pluginState
)

type pluginState struct {
	policyTags sync.Map // native reference -> existing local audit pseudonym
	q          *queue.Queue
	st         *store.Store
	dataDir    string
	logPath    string
	workerWg   sync.WaitGroup

	clientKeySecret []byte
	// lifecycle prevents an in-flight observer from racing shutdown.
	lifecycle sync.RWMutex
	// shutdownOnce prevents double-close of q.shutdown.
	shutdownOnce sync.Once
	// epochMu serializes the consumer commit with DELETE, not queue consumption.
	epochMu sync.Mutex
	epoch   atomic.Uint64
	// summaries caches computed summary aggregates per (store version, query).
	summaries summaryCache
	// records caches paginated records query results per (store version, query).
	records recordsCache
}

// shutdown safely stops the consumer and flushes the store exactly once.
func (ps *pluginState) shutdown() {
	ps.shutdownOnce.Do(func() {
		// Exclude observers while stopping the queue and closing storage. Queue.Close
		// is itself idempotent, but this also protects the state transition around it.
		ps.lifecycle.Lock()
		defer ps.lifecycle.Unlock()
		ps.q.Close()
		done := make(chan struct{})
		safeGo("usage-audit shutdown wait", func() {
			defer close(done)
			ps.workerWg.Wait()
		})
		select {
		case <-done:
			if err := ps.st.Close(); err != nil {
				log.Printf("usage-audit: shutdown store: %v", err)
			}
		case <-time.After(5 * time.Second):
			// Never let plugin shutdown block indefinitely. Leave the resources
			// open if a worker fails to stop; closing them would race the worker.
			log.Printf("usage-audit: shutdown timed out; storage left open")
		}
	})
}

// ----------------------------------------------------------------------------
// Envelope helpers
// ----------------------------------------------------------------------------

type envelope struct {
	OK     bool            `json:"ok"`
	Result json.RawMessage `json:"result,omitempty"`
	Error  *envelopeError  `json:"error,omitempty"`
}

type envelopeError struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

// OKEnvelope marshals result into a success envelope.
func OKEnvelope(result any) []byte {
	r, err := json.Marshal(result)
	if err != nil {
		return ErrorEnvelope("marshal_error", err.Error())
	}
	raw, _ := json.Marshal(envelope{OK: true, Result: json.RawMessage(r)})
	return raw
}

// ErrorEnvelope builds an error envelope.
func ErrorEnvelope(code, message string) []byte {
	raw, _ := json.Marshal(envelope{
		OK:    false,
		Error: &envelopeError{Code: code, Message: message},
	})
	return raw
}

// ----------------------------------------------------------------------------
// HandleMethod — main RPC dispatch (called from main.go CGo bridge)
// ----------------------------------------------------------------------------

// HandleMethod dispatches a host→plugin RPC call.
// Returns (envelope bytes, true) on success or (error envelope, false) for unknown methods.
func HandleMethod(method string, request []byte) ([]byte, bool) {
	switch method {
	case pluginabi.MethodPluginRegister, pluginabi.MethodPluginReconfigure:
		return handleRegister(request), true

	case pluginabi.MethodPluginQuiesce:
		return OKEnvelope(map[string]any{}), true

	case pluginabi.MethodPluginShutdown:
		Shutdown()
		return OKEnvelope(map[string]any{}), true

	case pluginabi.MethodUsageHandle:
		handleUsage(request)
		// usage.handle response: host ignores content, just needs ok=true.
		return OKEnvelope(map[string]any{}), true

	case pluginabi.MethodManagementRegister:
		return handleManagementRegister(request), true

	case pluginabi.MethodManagementHandle:
		return handleManagementHandle(request), true

	default:
		return ErrorEnvelope("unknown_method", fmt.Sprintf("unknown method: %s", method)), false
	}
}

// ----------------------------------------------------------------------------
// plugin.register / plugin.reconfigure
// ----------------------------------------------------------------------------

type registrationResponse struct {
	SchemaVersion uint32             `json:"schema_version"`
	Metadata      pluginapi.Metadata `json:"metadata"`
	Capabilities  map[string]bool    `json:"capabilities"`
}

func handleRegister(request []byte) []byte {
	var req struct {
		SchemaVersion uint32 `json:"schema_version"`
		ConfigYAML    []byte `json:"config_yaml"`
	}
	_ = json.Unmarshal(request, &req)
	cfg := parsePluginConfig(req.ConfigYAML)

	// Tear down any existing state (reconfigure path, or repeated register in tests).
	stateMu.Lock()
	old := state
	state = nil
	stateMu.Unlock()
	if old != nil {
		old.shutdown()
	}

	// Resolve data directory.
	// Precedence: environment variable, plugin config (plugins.configs.usage-audit), per-user default.
	dataDir := strings.TrimSpace(os.Getenv("USAGE_AUDIT_DATA_DIR"))
	if dataDir == "" {
		dataDir = cfg.dataDir
	}
	if dataDir == "" {
		dataDir = defaultDataDir()
	}
	if dataDir == "" {
		log.Printf("usage-audit: no data directory; set data_dir in the plugin config or USAGE_AUDIT_DATA_DIR")
		return buildRegistrationResponse(req.SchemaVersion)
	}
	if err := os.MkdirAll(dataDir, 0o750); err != nil {
		log.Printf("usage-audit: mkdir %s: %v", dataDir, err)
		// Return registration without storage — usage records will be silently dropped.
		return buildRegistrationResponse(req.SchemaVersion)
	}

	logPath := filepath.Join(dataDir, "usage.jsonl")
	st, err := store.OpenWithOptions(logPath, store.DefaultMaxBytes, store.DefaultMaxRotation, store.Options{
		StrictDecoding: strictDecodingEnabled() || cfg.strict,
	})
	if err != nil {
		log.Printf("usage-audit: open store %s: %v", logPath, err)
		return buildRegistrationResponse(req.SchemaVersion)
	}

	q := queue.New(queue.DefaultCapacity)
	ps := &pluginState{
		q:       q,
		st:      st,
		dataDir: dataDir,
		logPath: logPath,
	}
	ps.clientKeySecret, err = loadClientKeySecret(dataDir)
	if err != nil {
		log.Printf("usage-audit: client API key breakdown unavailable: %v", err)
	}
	ps.workerWg.Add(1)
	safeGo("usage-audit consumer", ps.consumeLoop)

	stateMu.Lock()
	state = ps
	stateMu.Unlock()

	return buildRegistrationResponse(req.SchemaVersion)
}

func strictDecodingEnabled() bool {
	switch strings.ToLower(strings.TrimSpace(os.Getenv("USAGE_AUDIT_STRICT_DECODING"))) {
	case "1", "true", "yes", "on":
		return true
	default:
		return false
	}
}

// pluginConfigFields documents the optional plugin-owned settings shown by
// management clients. Every field is optional: the plugin works out of the box.
var pluginConfigFields = []pluginapi.ConfigField{
	{Name: "data_dir", Type: pluginapi.ConfigFieldTypeString, Description: "Directory for usage.jsonl. Default: <user-config-dir>/cliproxyapi/usage-audit."},
	{Name: "strict_decoding", Type: pluginapi.ConfigFieldTypeBoolean, Description: "Quarantine records with unknown fields instead of tolerating them. Default false."},
}

type pluginConfig struct {
	dataDir string
	strict  bool
}

// parsePluginConfig reads the optional settings from the plugin's config_yaml
// (JSON or simple top-level "key: value" YAML).
func parsePluginConfig(raw []byte) pluginConfig {
	var c pluginConfig
	if len(raw) == 0 {
		return c
	}
	var m map[string]any
	if json.Unmarshal(raw, &m) == nil {
		if v, ok := m["data_dir"].(string); ok {
			c.dataDir = strings.TrimSpace(v)
		}
		if v, ok := m["strict_decoding"].(bool); ok {
			c.strict = v
		}
		return c
	}
	for _, line := range strings.Split(string(raw), "\n") {
		k, v, ok := strings.Cut(line, ":")
		if !ok || strings.HasPrefix(line, " ") || strings.HasPrefix(line, "\t") {
			continue
		}
		v = strings.Trim(strings.TrimSpace(v), `"'`)
		switch strings.TrimSpace(k) {
		case "data_dir":
			if !strings.ContainsAny(v, "{[") {
				c.dataDir = v
			}
		case "strict_decoding":
			c.strict = strings.EqualFold(v, "true")
		}
	}
	return c
}

func buildRegistrationResponse(hostSchemaVersion uint32) []byte {
	sv := pluginabi.SchemaVersion
	if hostSchemaVersion > 0 && hostSchemaVersion < sv {
		sv = hostSchemaVersion
	}
	return OKEnvelope(registrationResponse{
		SchemaVersion: sv,
		Metadata: pluginapi.Metadata{
			Name:             pluginName,
			Version:          pluginVersion,
			Author:           pluginAuthor,
			GitHubRepository: pluginRepoURL,
			Logo:             pluginLogo,
			ConfigFields:     pluginConfigFields,
		},
		Capabilities: map[string]bool{
			"usage_plugin":   true,
			"management_api": true,
		},
	})
}

// ----------------------------------------------------------------------------
// usage.handle
// ----------------------------------------------------------------------------

// usageHandleRequest mirrors pluginapi.UsageRecord JSON field names.
// Go struct field names match the JSON keys emitted by the host RPC serializer
// (rpc_client.go: callPlugin marshals pluginapi.UsageRecord directly).
type usageHandleRequest struct {
	IsNativeKey          bool         `json:"IsNativeKey"`
	Provider             string       `json:"Provider"`
	ExecutorType         string       `json:"ExecutorType"`
	Model                string       `json:"Model"`
	Alias                string       `json:"Alias"`
	APIKey               string       `json:"APIKey"`
	SessionID            string       `json:"SessionID"`
	ParentSessionID      string       `json:"ParentSessionID"`
	AuthID               string       `json:"AuthID"`    // intentionally NOT stored
	AuthIndex            string       `json:"AuthIndex"` // stable index — stored
	AuthType             string       `json:"AuthType"`
	Source               string       `json:"Source"`
	ReasoningEffort      string       `json:"ReasoningEffort"`
	ServiceTier          string       `json:"ServiceTier"`
	EffectiveServiceTier string       `json:"EffectiveServiceTier"`
	ResponseServiceTier  string       `json:"ResponseServiceTier"`
	Generate             bool         `json:"Generate"`
	RequestedAt          time.Time    `json:"RequestedAt"`
	Latency              int64        `json:"Latency"` // nanoseconds
	TTFT                 int64        `json:"TTFT"`    // nanoseconds
	Failed               bool         `json:"Failed"`
	Failure              usageFailure `json:"Failure"`
	Detail               usageDetail  `json:"Detail"`
	// Flat token fields are accepted for compatibility with older host/test
	// serializers; the canonical wire shape remains Detail.{...}.
	InputTokens         int64 `json:"InputTokens"`
	OutputTokens        int64 `json:"OutputTokens"`
	ReasoningTokens     int64 `json:"ReasoningTokens"`
	CachedTokens        int64 `json:"CachedTokens"`
	CacheReadTokens     int64 `json:"CacheReadTokens"`
	CacheCreationTokens int64 `json:"CacheCreationTokens"`
	TotalTokens         int64 `json:"TotalTokens"`
}

type usageFailure struct {
	StatusCode int    `json:"StatusCode"`
	Body       string `json:"Body"`
}

type usageDetail struct {
	InputTokens         int64 `json:"InputTokens"`
	OutputTokens        int64 `json:"OutputTokens"`
	ReasoningTokens     int64 `json:"ReasoningTokens"`
	CachedTokens        int64 `json:"CachedTokens"`
	CacheReadTokens     int64 `json:"CacheReadTokens"`
	CacheCreationTokens int64 `json:"CacheCreationTokens"`
	TotalTokens         int64 `json:"TotalTokens"`
}

func handleUsage(request []byte) {
	stateMu.RLock()
	ps := state
	stateMu.RUnlock()
	if ps == nil {
		return // store not ready; drop silently
	}

	// Capture before decoding: observers already in flight at DELETE are stale.
	epoch := ps.epoch.Load()
	var rec usageHandleRequest
	if err := json.Unmarshal(request, &rec); err != nil {
		log.Printf("usage-audit: unmarshal usage.handle: %v", err)
		return
	}
	// Some older callers emitted token fields at the top level. Preserve that
	// compatibility without changing the canonical nested Detail contract.
	if rec.Detail.InputTokens == 0 && rec.Detail.OutputTokens == 0 && rec.Detail.TotalTokens == 0 &&
		rec.Detail.ReasoningTokens == 0 && rec.Detail.CachedTokens == 0 && rec.Detail.CacheReadTokens == 0 && rec.Detail.CacheCreationTokens == 0 {
		rec.Detail = usageDetail{
			InputTokens: rec.InputTokens, OutputTokens: rec.OutputTokens,
			ReasoningTokens: rec.ReasoningTokens, CachedTokens: rec.CachedTokens,
			CacheReadTokens: rec.CacheReadTokens, CacheCreationTokens: rec.CacheCreationTokens,
			TotalTokens: rec.TotalTokens,
		}
	}

	if rec.IsNativeKey {
		ps.observeNative(rec.APIKey)
	}
	lr := store.LogRecord{
		T:            time.Now().UTC(),
		Provider:     rec.Provider,
		ExecutorType: rec.ExecutorType,
		Model:        rec.Model,
		Alias:        rec.Alias,
		// Only a local pseudonym may enter the queue, never the raw APIKey.
		ClientKeyTag:    ps.clientKeyTag(rec.APIKey),
		SessionID:       rec.SessionID,
		ParentSessionID: rec.ParentSessionID,
		// AuthID is intentionally omitted — only the stable AuthIndex is stored.
		AuthIndex: rec.AuthIndex,
		AuthType:  rec.AuthType,
		// Source is deliberately omitted: the host fills it with the account e-mail,
		// the upstream API key of an API-key credential, or the client API key.
		ReasoningEffort:      rec.ReasoningEffort,
		ServiceTier:          rec.ServiceTier,
		EffectiveServiceTier: rec.EffectiveServiceTier,
		ResponseServiceTier:  rec.ResponseServiceTier,
		Generate:             rec.Generate, // false ≠ missing; preserved explicitly
		RequestedAt:          rec.RequestedAt,
		LatencyMs:            float64(rec.Latency) / float64(time.Millisecond),
		TTFTMs:               float64(rec.TTFT) / float64(time.Millisecond),
		Failed:               rec.Failed,
		FailureStatus:        rec.Failure.StatusCode,
		// All token fields: zero is valid (token-count-only request or upstream omission).
		InputTokens:         rec.Detail.InputTokens,
		OutputTokens:        rec.Detail.OutputTokens,
		ReasoningTokens:     rec.Detail.ReasoningTokens,
		CachedTokens:        rec.Detail.CachedTokens,
		CacheReadTokens:     rec.Detail.CacheReadTokens,
		CacheCreationTokens: rec.Detail.CacheCreationTokens,
		TotalTokens:         rec.Detail.TotalTokens,
	}

	line, err := json.Marshal(queuedUsage{LogRecord: lr, Epoch: epoch})
	if err != nil {
		log.Printf("usage-audit: marshal log record: %v", err)
		return
	}
	ps.lifecycle.RLock()
	ps.q.Enqueue(queue.Record(line))
	ps.lifecycle.RUnlock()
}

// consumeLoop is the single background goroutine draining q → st.
// Errors are logged; they never propagate to the request path. A panic while
// handling one record is recovered and logged, and consumption restarts, so a
// single bad record can neither stop recording nor crash the host process.
func (ps *pluginState) consumeLoop() {
	defer ps.workerWg.Done()
	for !runRecovered("usage-audit consumer", ps.consumeUntilShutdown) {
		// The record that panicked was already dequeued; keep consuming the rest.
	}
}

// storeFlushInterval bounds how long an accepted record may sit in the store's
// write buffer: the store also flushes every 256 lines, but a quiet server must
// not keep a handful of records only in memory until shutdown.
var storeFlushInterval = 2 * time.Second

// consumeUntilShutdown returns normally only after shutdown was observed and the
// remaining records were drained.
func (ps *pluginState) consumeUntilShutdown() {
	tick := time.NewTicker(storeFlushInterval)
	defer tick.Stop()
	for {
		select {
		case rec, ok := <-ps.q.Consume():
			if !ok {
				// Channel closed by shutdown — drain any remaining items.
				ps.drainRemaining()
				return
			}
			ps.appendRecord(rec)
		case <-tick.C:
			if _, err := ps.st.FlushPending(); err != nil {
				log.Printf("usage-audit: periodic flush: %v", err)
			}
		case <-ps.q.ShutdownCh():
			ps.drainRemaining()
			return
		}
	}
}

func (ps *pluginState) drainRemaining() {
	for {
		select {
		case rec, ok := <-ps.q.Consume():
			if !ok {
				return
			}
			ps.appendRecord(rec)
		default:
			if err := ps.st.Flush(); err != nil {
				log.Printf("usage-audit: drain flush: %v", err)
			}
			return
		}
	}
}

type queuedUsage struct {
	store.LogRecord
	Epoch uint64 `json:"queue_epoch"`
}

// appendTestHook, when set (tests only), runs before each record is stored.
var appendTestHook func(*store.LogRecord)

func (ps *pluginState) appendRecord(rec queue.Record) {
	var lr queuedUsage
	if err := json.Unmarshal(rec, &lr); err != nil {
		log.Printf("usage-audit: consumer unmarshal: %v", err)
		return
	}
	ps.epochMu.Lock()
	defer ps.epochMu.Unlock()
	if lr.Epoch != ps.epoch.Load() {
		return
	}
	if appendTestHook != nil {
		appendTestHook(&lr.LogRecord)
	}
	if err := ps.st.Append(lr.LogRecord); err != nil {
		log.Printf("usage-audit: store append: %v", err)
	}
}

// ----------------------------------------------------------------------------
// management.register
// ----------------------------------------------------------------------------

type mgmtRoute struct {
	Method string `json:"Method"`
	Path   string `json:"Path"`
}

// resourceRoute mirrors pluginapi.ResourceRoute (JSON field names match the
// host RPC decoder, which uses default Go field names — no json tags).
type resourceRoute struct {
	Path        string `json:"Path"`
	Menu        string `json:"Menu"`
	Description string `json:"Description"`
}

type mgmtRegisterResponse struct {
	Routes    []mgmtRoute     `json:"routes"`
	Resources []resourceRoute `json:"resources"`
}

// mgmtBase is the prefix for all plugin management routes.
// Host constraint: must be under /v0/management/, no wildcards.
const mgmtBase = "/v0/management/plugins/usage-audit"

// resourceBase is the host prefix for browser-navigable plugin resources.
// Resource requests are dispatched to management.handle with the full URL path.
const resourceBase = "/v0/resource/plugins/usage-audit"

// resourceDashboard is the single browser-navigable resource exposed by this
// plugin. Its Menu label makes it appear in the management console sidebar.
//
// Menu and Description are single plain strings the host registers once at
// start-up; the Management Center shows Description verbatim as the collapsed
// sidebar tooltip and has no locale support for plugin text (upstream #4485 was
// closed as not planned). So the tooltip cannot follow the console language and
// carries both languages instead: English first, then Korean, joined by " · ".
var resourceDashboard = resourceRoute{
	Path:        "/dashboard",
	Menu:        "Usage Audit", // matches the plugin store name; the host registers it once, so it cannot follow the page language
	Description: "Token usage and request log dashboard · 토큰 사용량·요청 로그 대시보드",
}

func handleManagementRegister(_ []byte) []byte {
	return OKEnvelope(mgmtRegisterResponse{
		Routes: []mgmtRoute{
			{Method: "GET", Path: mgmtBase + "/dashboard"},
			{Method: "GET", Path: mgmtBase + "/records"},
			{Method: "GET", Path: mgmtBase + "/summary"},
			{Method: "DELETE", Path: mgmtBase + "/records"},
			// Dashboard-shaped bounded data for the browser UI (/data/summary omits auth_index;
			// /data/records includes auth_index and auth_type for authenticated routing detail).
			{Method: "GET", Path: mgmtBase + "/data/summary"},
			{Method: "GET", Path: mgmtBase + "/data/records"},
			{Method: "POST", Path: mgmtBase + "/data/key-policy"},
		},
		// /v0/resource/... is unauthenticated, so only the static page shell and
		// fonts live here. All usage data is served from the authenticated
		// /v0/management/plugins/usage-audit/... routes above.
		Resources: []resourceRoute{
			resourceDashboard,
			{Path: "/assets/fonts/manrope-variable.woff2", Menu: "", Description: ""},
			{Path: "/assets/fonts/suit-regular.woff2", Menu: "", Description: ""},
			{Path: "/assets/fonts/suit-semibold.woff2", Menu: "", Description: ""},
		},
	})
}

// ----------------------------------------------------------------------------
// management.handle — sub-route dispatch
// ----------------------------------------------------------------------------

// managementHandleRequest mirrors pluginapi.ManagementRequest JSON fields.
type managementHandleRequest struct {
	Method string              `json:"Method"`
	Path   string              `json:"Path"`
	Query  map[string][]string `json:"Query"`
	Body   []byte              `json:"Body"`
}

type managementResponse struct {
	StatusCode int                 `json:"StatusCode"`
	Headers    map[string][]string `json:"Headers"`
	Body       []byte              `json:"Body"`
}

func handleManagementHandle(request []byte) []byte {
	var req managementHandleRequest
	if err := json.Unmarshal(request, &req); err != nil {
		return OKEnvelope(managementResponse{StatusCode: 400, Body: jsonStr(`{"error":"bad request","code":"bad_request"}`)})
	}
	method := strings.ToUpper(strings.TrimSpace(req.Method))
	path := strings.TrimRight(strings.TrimSpace(req.Path), "/")

	switch {
	// Dashboard is reachable both as a management API route and as a
	// browser-navigable resource under the host resource prefix. The bare
	// "/dashboard" form is accepted defensively for relative dispatches.
	case method == "GET" && (path == mgmtBase+"/dashboard" || path == resourceBase+"/dashboard" || path == "/dashboard"):
		return handleGetDashboard()
	case method == "GET" && path == mgmtBase+"/records":
		return handleGetRecords(req)
	case method == "GET" && path == mgmtBase+"/summary":
		return handleGetSummary(req)
	case method == "GET" && path == resourceBase+"/assets/fonts/manrope-variable.woff2":
		return fontResourceResp(manropeVariableWOFF2)
	case method == "GET" && path == resourceBase+"/assets/fonts/suit-regular.woff2":
		return fontResourceResp(suitRegularWOFF2)
	case method == "GET" && path == resourceBase+"/assets/fonts/suit-semibold.woff2":
		return fontResourceResp(suitSemiboldWOFF2)
	case method == "POST" && path == mgmtBase+"/data/key-policy":
		return handlePolicyTag(req)
	case method == "GET" && path == mgmtBase+"/data/records":
		return handleGetDashboardRecords(req)
	case method == "GET" && path == mgmtBase+"/data/summary":
		return handleGetDashboardSummary(req)
	case method == "DELETE" && path == mgmtBase+"/records":
		return handleDeleteRecords()
	default:
		return OKEnvelope(managementResponse{StatusCode: 404, Body: jsonStr(`{"error":"not found","code":"not_found"}`)})
	}
}

// ----------------------------------------------------------------------------
// GET /dashboard — self-contained dashboard UI
// ----------------------------------------------------------------------------

// dashboardSecurityHeaders hardens the self-contained page. Inline scripts are
// allowed by their SHA-256 hashes only (no 'unsafe-inline'), so an injected
// script or on*= handler attribute cannot run. style-src keeps 'unsafe-inline'
// because the page and its UI bundle set style attributes. Everything else is
// locked down: no external origins, framing only by the same origin (the
// management console embeds this page), no sniffing, no referrer, no plugin
// content, no base-tag or form-target hijacking.
var dashboardSecurityHeaders = map[string][]string{
	"Content-Security-Policy": {dashboardCSP(DashboardHTML)},
	"X-Content-Type-Options":  {"nosniff"},
	"Referrer-Policy":         {"no-referrer"},
	"X-Frame-Options":         {"SAMEORIGIN"},
}

// inlineScriptRE matches every inline <script> element. The page is assembled
// once from embedded files, so the hashes are computed once at start-up.
var inlineScriptRE = regexp.MustCompile(`(?is)<script\b([^>]*)>(.*?)</script>`)

// dashboardCSP returns the page's Content-Security-Policy with one
// 'sha256-…' source per inline script body (hashed exactly as served).
func dashboardCSP(page string) string {
	var hashes []string
	for _, m := range inlineScriptRE.FindAllStringSubmatch(page, -1) {
		sum := sha256.Sum256([]byte(m[2]))
		hashes = append(hashes, "'sha256-"+base64.StdEncoding.EncodeToString(sum[:])+"'")
	}
	return "default-src 'none'; script-src " + strings.Join(hashes, " ") +
		"; style-src 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'"
}

var (
	dashboardRespOnce sync.Once
	dashboardRespEnv  []byte
)

// handleGetDashboard returns the fully encoded dashboard envelope. Status,
// headers (static CSP) and body (embedded assets) are constants that do not
// depend on the request, language, key or plugin state, so the envelope is built
// once. The result is read-only; the C bridge copies it and never mutates it.
func handleGetDashboard() []byte {
	dashboardRespOnce.Do(func() {
		headers := map[string][]string{
			"Content-Type":  {"text/html; charset=utf-8"},
			"Cache-Control": {"no-store"},
		}
		for k, v := range dashboardSecurityHeaders {
			headers[k] = v
		}
		dashboardRespEnv = OKEnvelope(managementResponse{
			StatusCode: 200,
			Headers:    headers,
			Body:       []byte(DashboardHTML),
		})
	})
	return dashboardRespEnv
}

func parseTimeQuery(val string, isTo bool) (*time.Time, error) {
	return parseTimeQueryInLocation(val, isTo, time.UTC)
}

func parseTimeQueryInLocation(val string, isTo bool, loc *time.Location) (*time.Time, error) {
	val = strings.TrimSpace(val)
	if val == "" {
		return nil, nil
	}
	// Try RFC3339
	if t, err := time.Parse(time.RFC3339Nano, val); err == nil {
		return &t, nil
	}
	if t, err := time.Parse(time.RFC3339, val); err == nil {
		return &t, nil
	}
	// Try YYYY-MM-DD. Bare dates are calendar dates in the requested location;
	// RFC3339 values above remain absolute instants.
	if loc == nil {
		loc = time.UTC
	}
	if t, err := time.ParseInLocation("2006-01-02", val, loc); err == nil {
		if isTo {
			nextDay := t.AddDate(0, 0, 1)
			t = nextDay.Add(-time.Nanosecond)
		}
		return &t, nil
	}
	return nil, newAPIError(codeInvalidTime, "invalid time format: %s", val)
}

func parseTimezoneLocation(query map[string][]string) (*time.Location, error) {
	value := strings.TrimSpace(queryFirst(query, "time_zone"))
	if value == "" {
		return nil, nil
	}
	if len(value) > 128 || strings.ContainsAny(value, "\x00\r\n") {
		return nil, newAPIError(codeInvalidTimeZone, "invalid time zone: %s", value)
	}
	loc, err := time.LoadLocation(value)
	if err != nil {
		return nil, newAPIError(codeInvalidTimeZone, "invalid time zone: %s", value)
	}
	return loc, nil
}

func parseTimezoneOffset(query map[string][]string) (time.Duration, error) {
	value := strings.TrimSpace(queryFirst(query, "tz_offset"))
	if value == "" {
		return 0, nil
	}
	offsetMinutes, err := strconv.Atoi(value)
	if err != nil || offsetMinutes < -14*60 || offsetMinutes > 14*60 {
		return 0, newAPIError(codeInvalidTZOffset, "invalid timezone offset: %s", value)
	}
	// JavaScript getTimezoneOffset() is UTC - local time, so negate it to
	// convert a UTC timestamp into the browser's local wall-clock date.
	return -time.Duration(offsetMinutes) * time.Minute, nil
}

var clientKeyTagPattern = regexp.MustCompile(`^[A-Za-z0-9_-]{12}$`)

func parseFilterOptions(query map[string][]string) (store.FilterOptions, error) {
	var opts store.FilterOptions
	var err error
	loc, err := parseTimezoneLocation(query)
	if err != nil {
		return opts, err
	}
	if loc == nil {
		loc = time.UTC
	}

	fromStr := queryFirst(query, "from")
	if fromStr == "" {
		fromStr = queryFirst(query, "since") // backwards compatibility
	}
	if fromStr != "" {
		opts.From, err = parseTimeQueryInLocation(fromStr, false, loc)
		if err != nil {
			return opts, err
		}
	}

	toStr := queryFirst(query, "to")
	if toStr != "" {
		opts.To, err = parseTimeQueryInLocation(toStr, true, loc)
		if err != nil {
			return opts, err
		}
	}

	if opts.From != nil && opts.To != nil && opts.To.Before(*opts.From) {
		return opts, newAPIError(codeInvalidRange, "from must not be after to")
	}

	now := time.Now().Add(5 * time.Minute) // tolerate slight clock skew
	if opts.From != nil && opts.From.After(now) {
		return opts, newAPIError(codeFutureFrom, "future timestamp not allowed for from")
	}

	opts.Provider = queryFirst(query, "provider")
	opts.ProviderGroup = queryFirst(query, "provider_group")
	if opts.ProviderGroup != "" && opts.ProviderGroup != "mistral" {
		return opts, newAPIError(codeBadRequest, "invalid provider group")
	}
	opts.Model = queryFirst(query, "model")
	opts.Source = queryFirst(query, "source")
	opts.ExecutorType = queryFirst(query, "executor_type")
	opts.AuthIndex = queryFirst(query, "auth_index")
	opts.ClientKeyTag = queryFirst(query, "client_key_tag")
	if opts.ClientKeyTag != "" && opts.ClientKeyTag != "unknown" && !clientKeyTagPattern.MatchString(opts.ClientKeyTag) {
		return opts, newAPIError(codeBadRequest, "invalid client key tag")
	}
	// "endpoint" is a single UI-facing filter matching ExecutorType OR Source.
	opts.Endpoint = queryFirst(query, "endpoint")

	status := strings.ToLower(queryFirst(query, "status"))
	if status != "" {
		if status != "success" && status != "failed" {
			return opts, newAPIError(codeInvalidStatus, "invalid status filter: %s", status)
		}
		opts.Status = status
	}

	return opts, nil
}

// ----------------------------------------------------------------------------
// GET /records — newest-first filtered tail of JSONL log
// ----------------------------------------------------------------------------

func handleGetRecords(req managementHandleRequest) []byte {
	stateMu.RLock()
	ps := state
	stateMu.RUnlock()
	if ps == nil {
		return jsonMgmtResp(503, errorBody(codeStoreNotReady, "store not ready"))
	}

	opts, err := parseFilterOptions(req.Query)
	if err != nil {
		return jsonMgmtResp(400, errorBodyFrom(err))
	}

	limit := 50
	if v := queryFirst(req.Query, "limit"); v != "" {
		n, err := strconv.Atoi(v)
		if err != nil || n <= 0 || n > 500 {
			return jsonMgmtResp(400, errorBody(codeInvalidLimit, "invalid limit; must be 1..500"))
		}
		limit = n
	}

	pageNum := 0
	if v := queryFirst(req.Query, "page"); v != "" {
		p, err := strconv.Atoi(v)
		if err != nil || p < 1 || p > 100000 {
			return jsonMgmtResp(400, errorBody(codeInvalidPage, "invalid page; must be 1..100000"))
		}
		pageNum = p
	}

	ps.lifecycle.RLock()
	defer ps.lifecycle.RUnlock()
	cursorVal := queryFirst(req.Query, "cursor")
	paged, nextCursor, totalCount, hasMore, err := cachedRecordsPageQuery(ps, opts, "management", cursorVal, pageNum, limit)
	if err != nil {
		status, code, message := recordsPageFailure(err)
		if status == 500 {
			log.Printf("usage-audit: records read: %v", err)
		}
		return jsonMgmtResp(status, map[string]any{"error": message, "code": code, "storage_health": ps.st.Health()})
	}
	resp := map[string]any{
		"records":        paged,
		"count":          len(paged),
		"total_count":    totalCount,
		"has_more":       hasMore,
		"storage_health": ps.st.Health(),
		"dropped":        ps.q.DroppedCount(),
	}
	if pageNum > 0 {
		resp["page"] = pageNum
	}
	if nextCursor != "" {
		resp["next_cursor"] = nextCursor
	}

	return jsonMgmtResp(200, resp)
}

// ----------------------------------------------------------------------------
// GET /summary — token aggregates per provider/model/auth_index
// ----------------------------------------------------------------------------

type summaryKey struct {
	Provider  string
	Model     string
	AuthIndex string
}

type summaryBucket struct {
	Provider            string `json:"provider"`
	Model               string `json:"model"`
	AuthIndex           string `json:"auth_index"`
	Requests            int64  `json:"requests"`
	Failures            int64  `json:"failures"`
	InputTokens         int64  `json:"input_tokens"`
	FreshInputTokens    int64  `json:"fresh_input_tokens"`
	OutputTokens        int64  `json:"output_tokens"`
	ReasoningTokens     int64  `json:"reasoning_tokens"`
	CachedTokens        int64  `json:"cached_tokens"`
	CacheReadTokens     int64  `json:"cache_read_tokens"`
	CacheCreationTokens int64  `json:"cache_creation_tokens"`
	TotalTokens         int64  `json:"total_tokens"`
	GenerateCount       int64  `json:"generate_count"` // Generate=true records
}

type aggregateItem struct {
	Key                 string `json:"key"`
	Requests            int64  `json:"requests"`
	Failures            int64  `json:"failures"`
	InputTokens         int64  `json:"input_tokens"`
	FreshInputTokens    int64  `json:"fresh_input_tokens"`
	OutputTokens        int64  `json:"output_tokens"`
	ReasoningTokens     int64  `json:"reasoning_tokens"`
	CachedTokens        int64  `json:"cached_tokens"`
	CacheReadTokens     int64  `json:"cache_read_tokens"`
	CacheCreationTokens int64  `json:"cache_creation_tokens"`
	TotalTokens         int64  `json:"total_tokens"`
	GenerateCount       int64  `json:"generate_count"`
}

type tokenSemantics struct {
	Definition        string `json:"definition"`
	TotalSource       string `json:"total_source"`
	CachedRelation    string `json:"cached_relation"`
	ReasoningRelation string `json:"reasoning_relation"`
}

func handleGetSummary(req managementHandleRequest) []byte {
	status, body := summaryResult(req, false)
	return jsonMgmtResp(status, body)
}

// resourceSummaryBucket is summaryBucket without auth_index, which the
// unauthenticated resource routes must never expose.
type resourceSummaryBucket struct {
	Provider            string `json:"provider"`
	Model               string `json:"model"`
	Requests            int64  `json:"requests"`
	Failures            int64  `json:"failures"`
	InputTokens         int64  `json:"input_tokens"`
	FreshInputTokens    int64  `json:"fresh_input_tokens"`
	OutputTokens        int64  `json:"output_tokens"`
	ReasoningTokens     int64  `json:"reasoning_tokens"`
	CachedTokens        int64  `json:"cached_tokens"`
	CacheReadTokens     int64  `json:"cache_read_tokens"`
	CacheCreationTokens int64  `json:"cache_creation_tokens"`
	TotalTokens         int64  `json:"total_tokens"`
	GenerateCount       int64  `json:"generate_count"`
}

func toResourceSummaryBuckets(in []*summaryBucket) []resourceSummaryBucket {
	out := make([]resourceSummaryBucket, len(in))
	for i, b := range in {
		out[i] = resourceSummaryBucket{b.Provider, b.Model, b.Requests, b.Failures, b.InputTokens, b.FreshInputTokens,
			b.OutputTokens, b.ReasoningTokens, b.CachedTokens, b.CacheReadTokens, b.CacheCreationTokens, b.TotalTokens, b.GenerateCount}
	}
	return out
}

// summaryResult computes the aggregate response body. Records are scanned in
// place (no copy, no sort): aggregation is order-independent.
func summaryResult(req managementHandleRequest, resource bool) (int, any) {
	stateMu.RLock()
	ps := state
	stateMu.RUnlock()
	if ps == nil {
		return 503, errorBody(codeStoreNotReady, "store not ready")
	}

	opts, err := parseFilterOptions(req.Query)
	if err != nil {
		return 400, errorBodyFrom(err)
	}
	if resource {
		if err := boundResourceSummary(&opts); err != nil {
			return 400, errorBodyFrom(err)
		}
	}
	dailyTimezoneLocation, err := parseTimezoneLocation(req.Query)
	if err != nil {
		return 400, errorBodyFrom(err)
	}
	dailyTimezoneOffset, err := parseTimezoneOffset(req.Query)
	if err != nil {
		return 400, errorBodyFrom(err)
	}

	ps.lifecycle.RLock()
	defer ps.lifecycle.RUnlock()
	// Dashboards poll the same query repeatedly. When the store reports the same
	// version (no append, rotation, clear or external edit since), the aggregate
	// is identical, so it is reused instead of re-scanning every record. The
	// version is taken before the read: a concurrent append can only make the
	// entry newer than its key, which merely causes one extra miss.
	cacheKey := ""
	if version, verr := ps.st.Version(); verr == nil {
		zone := ""
		if dailyTimezoneLocation != nil {
			zone = dailyTimezoneLocation.String()
		}
		scope := "management"
		if resource {
			scope = "resource"
		}
		cacheKey = version + "|" + filterFingerprint(opts, scope) + "|" + zone + "|" + dailyTimezoneOffset.String()
		if cached, ok := ps.summaries.get(cacheKey); ok {
			return 200, summaryResponse(cached, ps)
		}
	}
	snap, err := ps.st.SnapshotView() // read-only: aggregation never mutates records
	if err != nil {
		log.Printf("usage-audit: summary read: %v", err)
		return 500, map[string]any{"error": "read failed", "code": codeReadFailed, "storage_health": ps.st.Health()}
	}
	recs := snap.Records

	buckets := make(map[summaryKey]*summaryBucket)
	dailyMap := make(map[string]*aggregateItem)
	byProviderMap := make(map[string]*aggregateItem)
	byEndpointMap := make(map[string]*aggregateItem)
	byModelMap := make(map[string]*aggregateItem)
	byAPIKeyMap := make(map[string]*aggregateItem)

	matched := 0
	dayCache := make(map[int64]string) // unix-hour -> formatted day (zone offsets are whole minutes; DST changes on hour edges)
	processRecord := func(r *store.LogRecord) bool {
		if !store.MatchRecord(r, &opts) {
			return true
		}
		matched++
		fresh := freshInputTokens(r)
		// Existing summary bucket
		k := summaryKey{Provider: r.Provider, Model: r.Model, AuthIndex: r.AuthIndex}
		b := buckets[k]
		if b == nil {
			b = &summaryBucket{Provider: r.Provider, Model: r.Model, AuthIndex: r.AuthIndex}
			buckets[k] = b
		}
		b.Requests++
		if r.Failed {
			b.Failures++
		}
		b.InputTokens += r.InputTokens
		b.FreshInputTokens += fresh
		b.OutputTokens += r.OutputTokens
		b.ReasoningTokens += r.ReasoningTokens
		b.CachedTokens += r.CachedTokens
		b.CacheReadTokens += r.CacheReadTokens
		b.CacheCreationTokens += r.CacheCreationTokens
		b.TotalTokens += r.TotalTokens
		if r.Generate {
			b.GenerateCount++
		}

		// Daily key (YYYY-MM-DD)
		ts := r.EffectiveTimestamp()
		hour := ts.Unix() / 3600
		if ts.Unix() < 0 {
			hour = -1 << 62 // pre-1970 timestamps: bypass cache
		}
		dayKey, ok := dayCache[hour]
		if !ok {
			if dailyTimezoneLocation != nil {
				dayKey = ts.In(dailyTimezoneLocation).Format("2006-01-02")
			} else {
				dayKey = ts.UTC().Add(dailyTimezoneOffset).Format("2006-01-02")
			}
			if hour != -1<<62 {
				dayCache[hour] = dayKey
			}
		}
		addAggregateItem(dailyMap, dayKey, r, fresh)
		addAggregateItem(byProviderMap, r.Provider, r, fresh)
		addAggregateItem(byModelMap, r.Model, r, fresh)

		// Endpoint: executor_type 우선, 없으면 source, 둘 다 없으면 unknown
		endpoint := r.ExecutorType
		if endpoint == "" {
			endpoint = r.Source
		}
		if endpoint == "" {
			endpoint = "unknown"
		}
		addAggregateItem(byEndpointMap, endpoint, r, fresh)
		groups := len(buckets) + len(dailyMap) + len(byProviderMap) + len(byEndpointMap) + len(byModelMap)
		if resource && groups > resourceSummaryMaxBuckets {
			return false
		}
		// Never sacrifice existing panels or return partial client totals when
		// this optional dimension would exceed the dashboard response budget.
		if byAPIKeyMap != nil {
			addAggregateItem(byAPIKeyMap, r.ClientKeyTag, r, fresh)
			if resource && groups+len(byAPIKeyMap) > resourceSummaryMaxBuckets {
				byAPIKeyMap = nil
			}
		}
		return true
	}

	if len(snap.Blocks) == 0 {
		for i := range recs {
			if !processRecord(&recs[i]) {
				return 400, errorBody(codeSummaryBucketLimit, "summary bucket limit exceeded; narrow range or filters")
			}
		}
	} else {
		for bi := range snap.Blocks {
			blk := &snap.Blocks[bi]
			if blockOutsideRange(blk, &opts) {
				continue
			}
			end := blk.End
			if end > len(recs) {
				end = len(recs)
			}
			for i := blk.Start; i < end; i++ {
				if !processRecord(&recs[i]) {
					return 400, errorBody(codeSummaryBucketLimit, "summary bucket limit exceeded; narrow range or filters")
				}
			}
		}
	}

	result := make([]*summaryBucket, 0, len(buckets))
	for _, b := range buckets {
		result = append(result, b)
	}
	sort.Slice(result, func(i, j int) bool {
		if result[i].Provider != result[j].Provider {
			return result[i].Provider < result[j].Provider
		}
		if result[i].Model != result[j].Model {
			return result[i].Model < result[j].Model
		}
		return result[i].AuthIndex < result[j].AuthIndex
	})

	toAggList := func(m map[string]*aggregateItem) []*aggregateItem {
		list := make([]*aggregateItem, 0, len(m))
		for _, item := range m {
			list = append(list, item)
		}
		sort.Slice(list, func(i, j int) bool {
			return list[i].Key < list[j].Key
		})
		return list
	}

	var summaryOut any = result
	if resource {
		summaryOut = toResourceSummaryBuckets(result)
	}
	agg := &summaryAggregate{
		Summary:    summaryOut,
		Daily:      toAggList(dailyMap),
		ByProvider: toAggList(byProviderMap),
		ByEndpoint: toAggList(byEndpointMap),
		ByModel:    toAggList(byModelMap),
		TotalCount: matched,
	}
	if byAPIKeyMap != nil {
		agg.ByAPIKey = toAggList(byAPIKeyMap)
	}
	if cacheKey != "" {
		ps.summaries.put(cacheKey, agg)
	}
	return 200, summaryResponse(agg, ps)
}

// summaryAggregate is the record-derived, cacheable part of a summary response.
// It is shared between responses and must be treated as read-only.
type summaryAggregate struct {
	Summary    any
	Daily      []*aggregateItem
	ByProvider []*aggregateItem
	ByEndpoint []*aggregateItem
	ByModel    []*aggregateItem
	ByAPIKey   []*aggregateItem // nil (JSON null) only when the dashboard bucket limit was exceeded
	TotalCount int
}

var summaryTokenSemantics = tokenSemantics{
	Definition:        "fresh_input_tokens is provider-dependent: Claude/Anthropic input; otherwise max(0,input-cached_tokens), falling back to cache_read+cache_creation.",
	TotalSource:       "record.total_tokens",
	CachedRelation:    "subset_of_input",
	ReasoningRelation: "provider_reported_in_total_when_applicable",
}

// summaryResponse adds the live, non-cacheable fields (health, drop counter).
func summaryResponse(agg *summaryAggregate, ps *pluginState) map[string]any {
	return map[string]any{
		"summary":         agg.Summary,
		"daily":           agg.Daily,
		"by_provider":     agg.ByProvider,
		"by_endpoint":     agg.ByEndpoint,
		"by_model":        agg.ByModel,
		"by_api_key":      agg.ByAPIKey,
		"token_semantics": summaryTokenSemantics,
		"total_count":     agg.TotalCount,
		"storage_health":  ps.st.Health(),
		"dropped":         ps.q.DroppedCount(),
	}
}

// freshInputTokens is a documented heuristic: Claude/Anthropic reports cache
// independently, so all input is fresh; other providers report cache as an
// input subset. When cached_tokens is absent, cache_read+cache_creation is used.
func freshInputTokens(r *store.LogRecord) int64 {
	if isClaudeFamily(r) {
		return maxNonNegative(r.InputTokens)
	}
	cached := r.CachedTokens
	if cached == 0 {
		cached = r.CacheReadTokens + r.CacheCreationTokens
	}
	fresh := r.InputTokens - cached
	return maxNonNegative(fresh)
}

func isClaudeFamily(r *store.LogRecord) bool {
	for _, f := range [...]string{r.Provider, r.AuthType, r.ExecutorType, r.Source, r.Model} {
		if containsFold(f, "claude") || containsFold(f, "anthropic") {
			return true
		}
	}
	return false
}

// containsFold reports whether s contains the lowercase ASCII needle,
// ignoring ASCII case, without allocating.
func containsFold(s, needle string) bool {
	n := len(needle)
	for i := 0; i+n <= len(s); i++ {
		j := 0
		for ; j < n; j++ {
			c := s[i+j]
			if 'A' <= c && c <= 'Z' {
				c += 'a' - 'A'
			}
			if c != needle[j] {
				break
			}
		}
		if j == n {
			return true
		}
	}
	return false
}

func maxNonNegative(v int64) int64 {
	if v < 0 {
		return 0
	}
	return v
}

type resourceRecord struct {
	RequestedAt          time.Time `json:"requested_at,omitempty"`
	Provider             string    `json:"provider,omitempty"`
	Model                string    `json:"model,omitempty"`
	Alias                string    `json:"alias,omitempty"`
	ExecutorType         string    `json:"executor_type,omitempty"`
	ClientKeyTag         string    `json:"client_key_tag,omitempty"`
	AuthIndex            string    `json:"auth_index,omitempty"`
	AuthType             string    `json:"auth_type,omitempty"`
	Source               string    `json:"source,omitempty"`
	ReasoningEffort      string    `json:"reasoning_effort,omitempty"`
	ServiceTier          string    `json:"service_tier,omitempty"`
	EffectiveServiceTier string    `json:"effective_service_tier,omitempty"`
	ResponseServiceTier  string    `json:"response_service_tier,omitempty"`
	Input                int64     `json:"input"`
	FreshInput           int64     `json:"fresh_input"`
	Cached               int64     `json:"cached"`
	Output               int64     `json:"output"`
	Reasoning            int64     `json:"reasoning"`
	Total                int64     `json:"total"`
	Latency              float64   `json:"latency"`
	TTFT                 float64   `json:"ttft"`
	Failed               bool      `json:"failed"`
	FailureStatus        int       `json:"failure_status,omitempty"`
}

func toResourceRecord(r store.LogRecord) resourceRecord {
	return resourceRecord{
		RequestedAt: r.EffectiveTimestamp(), Provider: r.Provider, Model: r.Model, Alias: r.Alias,
		ClientKeyTag: r.ClientKeyTag,
		ExecutorType: r.ExecutorType, AuthIndex: r.AuthIndex, AuthType: r.AuthType, Source: r.Source,
		ReasoningEffort: r.ReasoningEffort, ServiceTier: r.ServiceTier,
		EffectiveServiceTier: r.EffectiveServiceTier, ResponseServiceTier: r.ResponseServiceTier,
		Input: r.InputTokens, FreshInput: freshInputTokens(&r),
		Cached: r.CachedTokens, Output: r.OutputTokens, Reasoning: r.ReasoningTokens, Total: r.TotalTokens,
		Latency: r.LatencyMs, TTFT: r.TTFTMs, Failed: r.Failed, FailureStatus: r.FailureStatus,
	}
}

func addAggregateItem(m map[string]*aggregateItem, key string, r *store.LogRecord, fresh int64) {
	if key == "" {
		key = "unknown"
	}
	agg := m[key]
	if agg == nil {
		agg = &aggregateItem{Key: key}
		m[key] = agg
	}
	agg.Requests++
	if r.Failed {
		agg.Failures++
	}
	agg.InputTokens += r.InputTokens
	agg.FreshInputTokens += fresh
	agg.OutputTokens += r.OutputTokens
	agg.ReasoningTokens += r.ReasoningTokens
	agg.CachedTokens += r.CachedTokens
	agg.CacheReadTokens += r.CacheReadTokens
	agg.CacheCreationTokens += r.CacheCreationTokens
	agg.TotalTokens += r.TotalTokens
	if r.Generate {
		agg.GenerateCount++
	}
}

func cachedRecordsPageQuery(ps *pluginState, opts store.FilterOptions, scope, cursorVal string, pageNum, limit int) ([]store.LogRecord, string, int, bool, error) {
	cacheKey := ""
	if version, verr := ps.st.Version(); verr == nil {
		cacheKey = version + "|" + scope + "|" + filterFingerprint(opts, scope) + "|" +
			strconv.Itoa(pageNum) + "|" + strconv.Itoa(limit) + "|" + cursorVal
		if cached, ok := ps.records.get(cacheKey); ok {
			return cached.page, cached.nextCursor, cached.totalCount, cached.hasMore, nil
		}
	}
	page, nextCursor, totalCount, hasMore, err := recordsPageQuery(ps.st, opts, scope, cursorVal, pageNum, limit)
	if err != nil {
		return nil, "", 0, false, err
	}
	if cacheKey != "" {
		ps.records.put(cacheKey, &recordsPageResult{
			page:       page,
			nextCursor: nextCursor,
			totalCount: totalCount,
			hasMore:    hasMore,
		})
	}
	return page, nextCursor, totalCount, hasMore, nil
}

func handleGetDashboardRecords(req managementHandleRequest) []byte {
	stateMu.RLock()
	ps := state
	stateMu.RUnlock()
	if ps == nil {
		return jsonResourceResp(503, errorBody(codeStoreNotReady, "store not ready"))
	}
	opts, err := parseFilterOptions(req.Query)
	if err != nil {
		return jsonResourceResp(400, errorBodyFrom(err))
	}
	limit := 20
	if v := queryFirst(req.Query, "limit"); v != "" {
		n, e := strconv.Atoi(v)
		if e != nil || n < 1 || n > 100 {
			return jsonResourceResp(400, errorBody(codeInvalidLimit, "invalid limit; must be 1..100"))
		}
		limit = n
	}
	pageNum := 0
	if v := queryFirst(req.Query, "page"); v != "" {
		p, e := strconv.Atoi(v)
		if e != nil || p < 1 || p > 100000 {
			return jsonResourceResp(400, errorBody(codeInvalidPage, "invalid page; must be 1..100000"))
		}
		pageNum = p
	}
	ps.lifecycle.RLock()
	defer ps.lifecycle.RUnlock()
	page, nextCursor, totalCount, hasMore, err := cachedRecordsPageQuery(ps, opts, "resource", queryFirst(req.Query, "cursor"), pageNum, limit)
	if err != nil {
		status, code, message := recordsPageFailure(err)
		if status == 500 {
			log.Printf("usage-audit: resource records read: %v", err)
		}
		return jsonResourceResp(status, map[string]any{"error": message, "code": code, "storage_health": ps.st.Health()})
	}
	out := make([]resourceRecord, 0, len(page))
	for _, r := range page {
		out = append(out, toResourceRecord(r))
	}
	resp := map[string]any{"records": out, "count": len(out), "total_count": totalCount, "has_more": hasMore, "dropped": ps.q.DroppedCount(), "storage_health": ps.st.Health()}
	if pageNum > 0 {
		resp["page"] = pageNum
	}
	if nextCursor != "" {
		resp["next_cursor"] = nextCursor
	}
	return jsonResourceResp(200, resp)
}

func handleGetDashboardSummary(req managementHandleRequest) []byte {
	status, body := summaryResult(req, true)
	return jsonResourceResp(status, body)
}
func fontResourceResp(font []byte) []byte {
	return OKEnvelope(managementResponse{
		StatusCode: 200,
		Headers: map[string][]string{
			"Content-Type":           {"font/woff2"},
			"Cache-Control":          {"public, max-age=31536000, immutable"},
			"X-Content-Type-Options": {"nosniff"},
		},
		Body: font,
	})
}

func jsonResourceResp(status int, body any) []byte {
	var b []byte
	var e error
	if raw, ok := body.([]byte); ok {
		b = raw
	} else {
		b, e = json.Marshal(body)
	}
	if e != nil {
		b = []byte(`{"error":"marshal failed","code":"marshal_failed"}`)
	}
	return OKEnvelope(managementResponse{StatusCode: status, Headers: map[string][]string{"Content-Type": {"application/json"}, "Cache-Control": {"no-store"}, "X-Content-Type-Options": {"nosniff"}}, Body: b})
}

// ----------------------------------------------------------------------------
// DELETE /records — clear active and rotated logs under the Store writer lock
// ----------------------------------------------------------------------------

func handleDeleteRecords() []byte {
	stateMu.RLock()
	ps := state
	stateMu.RUnlock()
	if ps == nil {
		return jsonMgmtResp(503, errorBody(codeStoreNotReady, "store not ready"))
	}
	ps.lifecycle.RLock()
	defer ps.lifecycle.RUnlock()
	ps.epochMu.Lock()
	defer ps.epochMu.Unlock()
	// Advance even on filesystem failure; old queued data must never be replayed.
	ps.epoch.Add(1)
	if err := ps.st.Clear(); err != nil {
		log.Printf("usage-audit: delete records: %v", err)
		return jsonMgmtResp(500, errorBody(codeTruncateFailed, "truncate failed"))
	}
	return jsonMgmtResp(200, map[string]string{"status": "ok"})
}

// ----------------------------------------------------------------------------
// Shutdown — called from cliproxyPluginShutdown in main.go
// ----------------------------------------------------------------------------

// Shutdown drains the queue, flushes, and closes the store. Safe to call multiple times.
func Shutdown() {
	stateMu.Lock()
	ps := state
	state = nil
	stateMu.Unlock()
	if ps != nil {
		ps.shutdown()
	}
}

// ----------------------------------------------------------------------------
// Internal helpers
// ----------------------------------------------------------------------------

func jsonMgmtResp(status int, body any) []byte {
	b, err := json.Marshal(body)
	if err != nil {
		b = []byte(`{"error":"marshal failed","code":"marshal_failed"}`)
	}
	return OKEnvelope(managementResponse{
		StatusCode: status,
		Headers:    map[string][]string{"Content-Type": {"application/json"}},
		Body:       b,
	})
}

func jsonStr(s string) []byte { return []byte(s) }

func queryFirst(query map[string][]string, key string) string {
	if vals, ok := query[key]; ok && len(vals) > 0 {
		return strings.TrimSpace(vals[0])
	}
	return ""
}
