package plugin

import (
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"regexp"
	"strings"
)

var policyID = regexp.MustCompile(`^kp[0-9a-f]{32}$`)
var policyRef = regexp.MustCompile(`^[0-9a-f]{32}$`)

// Matches Key Policy's opaque nativeRef(callerScope(...)). Never store
// credentials or accept native key material from a management request.
func keyPolicyRef(value string) string {
	scope := sha256.Sum256([]byte("cli-proxy-api:caller-scope:v1\x00" + strings.TrimSpace(value)))
	ref := sha256.Sum256([]byte(fmt.Sprintf("key-policy:native:v1\x00%x", scope)))
	return fmt.Sprintf("%x", ref[:16])
}
func (ps *pluginState) observeNative(value string) {
	if tag := ps.clientKeyTag(value); tag != "" {
		ps.policyTags.Store(keyPolicyRef(value), tag)
	}
}
func handlePolicyTag(req managementHandleRequest) []byte {
	stateMu.RLock()
	ps := state
	stateMu.RUnlock()
	if ps == nil {
		return jsonResourceResp(503, errorBody(codeStoreNotReady, "store not ready"))
	}
	var in struct {
		Ref    string `json:"ref"`
		Issued string `json:"issued"`
	}
	if len(req.Body) > 256 || json.Unmarshal(req.Body, &in) != nil || !policyRef.MatchString(in.Ref) || (in.Issued != "" && (!policyID.MatchString(in.Issued) || keyPolicyRef("key-policy:"+in.Issued) != in.Ref)) {
		return jsonResourceResp(400, errorBody(codeBadRequest, "invalid policy reference"))
	}
	var tag string
	if in.Issued != "" {
		tag = ps.clientKeyTag("key-policy:" + in.Issued)
	} else if v, ok := ps.policyTags.Load(in.Ref); ok {
		tag = v.(string)
	}
	return jsonResourceResp(200, map[string]string{"client_key_tag": tag})
}
