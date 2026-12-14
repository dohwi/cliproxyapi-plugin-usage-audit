package plugin

import (
	"encoding/json"
	"testing"
)

func TestManagementPrivacy(t *testing.T) {
	for _, status := range []int{200, 400} {
		var env struct{ Result managementResponse }
		if err := json.Unmarshal(jsonMgmtResp(status, nil), &env); err != nil {
			t.Fatal(err)
		}
		for k, v := range map[string]string{"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"} {
			if h := env.Result.Headers[k]; len(h) != 1 || h[0] != v {
				t.Fatal(k)
			}
		}
	}
}
