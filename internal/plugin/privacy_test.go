package plugin

import (
	"encoding/json"
	"testing"
)

func TestManagementPrivacy(t *testing.T) {
	for _, tc := range []struct {
		status int
		code   string
		raw    []byte
	}{
		{200, "", jsonMgmtResp(200, nil)},
		{400, "bad_request", handleManagementHandle([]byte(`{`))},
		{404, "not_found", handleManagementHandle([]byte(`{"Method":"GET","Path":"/unknown"}`))},
	} {
		var env struct{ Result managementResponse }
		if err := json.Unmarshal(tc.raw, &env); err != nil {
			t.Fatal(err)
		}
		r := env.Result
		if r.StatusCode != tc.status {
			t.Fatalf("status %d, want %d", r.StatusCode, tc.status)
		}
		for k, v := range map[string]string{"Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"} {
			if h := r.Headers[k]; len(h) != 1 || h[0] != v {
				t.Errorf("status %d: %s = %v, want %s", tc.status, k, h, v)
			}
		}
		if tc.code != "" {
			var body struct{ Code, Error string }
			if json.Unmarshal(r.Body, &body) != nil || body.Code != tc.code || body.Error == "" {
				t.Errorf("status %d: invalid error body", tc.status)
			}
		}
	}
}
