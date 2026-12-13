package plugin_test

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"regexp"
	"testing"

	"github.com/dohwi/cliproxyapi-plugin-usage-audit/internal/plugin"
	"github.com/router-for-me/CLIProxyAPI/v8/sdk/pluginapi"
)

func TestClientKeyBreakdown(t *testing.T) {
	t.Setenv("USAGE_AUDIT_DATA_DIR", t.TempDir())
	t.Cleanup(plugin.Shutdown)
	callRegister(t)
	const base = "/v0/management/plugins/usage-audit"
	add := func(key, provider, auth string, failed bool) {
		r := makeUsageRecord(provider, "model", auth, 10, 5, true)
		r["APIKey"], r["Failed"] = key, failed
		callUsageHandle(t, r)
	}
	add("fixture-client-a", "a", "route1", false)
	callRegister(t) // drain to disk; the same key must keep its tag across restarts
	add("fixture-client-a", "b", "route2", true)
	add("fixture-client-b", "a", "route1", false)
	add("", "a", "route1", false)
	callRegister(t)

	type usage struct {
		Key      string `json:"key"`
		Requests int    `json:"requests"`
		Failures int    `json:"failures"`
		Tokens   int    `json:"total_tokens"`
	}
	read := func(path, provider string) map[string]usage {
		t.Helper()
		req := pluginapi.ManagementRequest{Method: "GET", Path: base + path}
		if provider != "" {
			req.Query = map[string][]string{"provider": {provider}}
		}
		resp := callManagement(t, req)
		var body struct {
			Rows []usage `json:"by_api_key"`
		}
		if resp.StatusCode != 200 || bytes.Contains(resp.Body, []byte("fixture-client")) || json.Unmarshal(resp.Body, &body) != nil {
			t.Fatalf("invalid or unsafe response from %s (%d)", path, resp.StatusCode)
		}
		out := make(map[string]usage)
		for _, row := range body.Rows {
			out[row.Key] = row
		}
		return out
	}
	rows := read("/data/summary", "")
	if len(rows) != 3 || rows["unknown"].Requests != 1 {
		t.Fatal("expected two client keys plus one unassigned request")
	}
	var tag string
	for k, row := range rows {
		if row.Requests == 2 {
			tag = k
		}
	}
	if !regexp.MustCompile(`^[A-Za-z0-9_-]{12}$`).MatchString(tag) || rows[tag].Failures != 1 || rows[tag].Tokens != 30 {
		t.Fatal("incorrect cross-provider totals for client A")
	}
	if read("/summary", "")[tag] != rows[tag] || read("/data/summary", "")[tag] != rows[tag] {
		t.Fatal("management or cached totals differ")
	}
	filtered := read("/data/summary", "b")
	if len(filtered) != 1 || filtered[tag].Requests != 1 || filtered[tag].Tokens != 15 {
		t.Fatal("provider filter not applied")
	}
	resp := callManagement(t, pluginapi.ManagementRequest{Method: "GET", Path: base + "/data/records"})
	if bytes.Count(resp.Body, []byte(`"client_key_tag":"`+tag+`"`)) != 2 || bytes.Contains(resp.Body, []byte("fixture-client")) {
		t.Fatal("record tags do not match breakdown")
	}

	t.Setenv("USAGE_AUDIT_DATA_DIR", t.TempDir())
	callRegister(t)
	add("fixture-client-a", "a", "route1", false)
	callRegister(t)
	if other := read("/summary", ""); len(other) != 1 || other[tag].Requests != 0 || other["unknown"].Requests != 0 {
		t.Fatal("expected distinct per-installation tags")
	}
}

func TestInvalidClientKeySecretKeepsUsageUnassigned(t *testing.T) {
	dir := t.TempDir()
	t.Setenv("USAGE_AUDIT_DATA_DIR", dir)
	if err := os.WriteFile(filepath.Join(dir, ".client-key-hmac"), nil, 0o600); err != nil {
		t.Fatal(err)
	}
	callRegister(t)
	t.Cleanup(plugin.Shutdown)
	callUsageHandle(t, makeUsageRecord("provider", "model", "route", 1, 2, true))
	callRegister(t)
	resp := callManagement(t, pluginapi.ManagementRequest{Method: "GET", Path: "/v0/management/plugins/usage-audit/data/summary"})
	if !bytes.Contains(resp.Body, []byte(`"by_api_key":[{"key":"unknown","requests":1`)) || bytes.Contains(resp.Body, []byte("k-test")) {
		t.Fatal("expected unassigned usage without a key fallback")
	}
}

func TestClientKeyFilter(t *testing.T) {
	t.Setenv("USAGE_AUDIT_DATA_DIR", t.TempDir())
	t.Cleanup(plugin.Shutdown)
	callRegister(t)
	for i, key := range []string{"", "fixture-a", "fixture-b", "fixture-a"} {
		r := makeUsageRecord("provider", "model", "same-route", int64(i), 1, true)
		r["APIKey"], r["Failed"] = key, i == 3
		callUsageHandle(t, r)
	}
	callRegister(t)
	type response struct {
		Count   int    `json:"total_count"`
		Next    string `json:"next_cursor"`
		Records []struct {
			Tag string `json:"client_key_tag"`
		} `json:"records"`
		Keys []struct {
			Key      string `json:"key"`
			Requests int    `json:"requests"`
		} `json:"by_api_key"`
		Daily []struct {
			Tokens int `json:"total_tokens"`
		} `json:"daily"`
	}
	get := func(path string, query map[string][]string, status int) response {
		t.Helper()
		resp := callManagement(t, pluginapi.ManagementRequest{Method: "GET", Path: "/v0/management/plugins/usage-audit" + path, Query: query})
		var body response
		if resp.StatusCode != status || json.Unmarshal(resp.Body, &body) != nil {
			t.Fatalf("%s: got %d, want %d and JSON", path, resp.StatusCode, status)
		}
		return body
	}
	var tag string
	for _, item := range get("/data/summary", nil, 200).Keys {
		if item.Requests == 2 {
			tag = item.Key
		}
	}
	if tag == "" {
		t.Fatal("no client tag")
	}
	for _, prefix := range []string{"/data", ""} {
		q := map[string][]string{"client_key_tag": {tag}}
		s := get(prefix+"/summary", q, 200)
		if s.Count != 2 || len(s.Keys) != 1 || s.Keys[0].Key != tag || len(s.Daily) != 1 || s.Daily[0].Tokens != 6 {
			t.Fatal("key-only summary or trend mismatch")
		}
		q["limit"] = []string{"1"}
		first := get(prefix+"/records", q, 200)
		if first.Count != 2 || first.Next == "" || len(first.Records) != 1 || first.Records[0].Tag != tag {
			t.Fatal("key-only records mismatch")
		}
		q["cursor"] = []string{first.Next}
		if second := get(prefix+"/records", q, 200); len(second.Records) != 1 || second.Records[0].Tag != tag || second.Next != "" {
			t.Fatal("cursor lost key filter")
		}
		q["client_key_tag"] = []string{"unknown"}
		get(prefix+"/records", q, 400)
		delete(q, "cursor")
		if unknown := get(prefix+"/records", q, 200); unknown.Count != 1 || len(unknown.Records) != 1 || unknown.Records[0].Tag != "" {
			t.Fatal("unknown filter returned tagged rows")
		}
		q["client_key_tag"] = []string{tag}
		q["status"] = []string{"failed"}
		q["page"] = []string{"1"}
		if failed := get(prefix+"/records", q, 200); failed.Count != 1 || len(failed.Records) != 1 || failed.Records[0].Tag != tag {
			t.Fatal("status and tag must intersect")
		}
		if get(prefix+"/summary", q, 200).Count != 1 {
			t.Fatal("combined filters ignored")
		}
		q["client_key_tag"] = []string{"bad-tag"}
		get(prefix+"/summary", q, 400)
		get(prefix+"/records", q, 400)
	}
}
