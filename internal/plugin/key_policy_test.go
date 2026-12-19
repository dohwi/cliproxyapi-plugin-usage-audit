package plugin

import (
	"bytes"
	"encoding/json"
	"fmt"
	"testing"
)

func TestPolicyTags(t *testing.T) {
	ps := &pluginState{clientKeySecret: []byte("fixture")}
	stateMu.Lock()
	old := state
	state = ps
	stateMu.Unlock()
	defer func() { stateMu.Lock(); state = old; stateMu.Unlock() }()
	check := func(value, id string, status int, want string) {
		t.Helper()
		req := managementHandleRequest{Body: []byte(fmt.Sprintf(`{"ref":%q,"issued":%q}`, keyPolicyRef(value), id))}
		var env struct {
			Result managementResponse `json:"result"`
		}
		json.Unmarshal(handlePolicyTag(req), &env)
		if env.Result.StatusCode != status || status == 200 && !bytes.Contains(env.Result.Body, []byte(`"client_key_tag":"`+want+`"`)) {
			t.Fatalf("bad mapping status %d", env.Result.StatusCode)
		}
	}
	id := "kp0123456789abcdef0123456789abcdef"
	v := "key-policy:" + id
	check(v, id, 200, ps.clientKeyTag(v))
	check("wrong", id, 400, "")
	check("native", "", 200, "")
	ps.observeNative("native")
	check("native", "", 200, ps.clientKeyTag("native"))
}
