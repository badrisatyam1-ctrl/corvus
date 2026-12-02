package api

import (
	"encoding/json"
	"testing"
)

func TestCredentialText(t *testing.T) {
	ini := "dns_cloudflare_api_token=ini"
	cases := []struct {
		name string
		raw  json.RawMessage
		want string
	}{
		{"nil", nil, ini}, {"null", json.RawMessage("null"), ini},
		{"string", json.RawMessage(`"dns_cloudflare_api_token=s"`), "dns_cloudflare_api_token=s"},
		{"empty string wins", json.RawMessage(`""`), ""},
		{"token object", json.RawMessage(`{"api_token":"t"}`), "dns_cloudflare_api_token=t"},
		{"empty token", json.RawMessage(`{"api_token":""}`), ini}, {"other", json.RawMessage(`{"other":"x"}`), ini},
		{"mixed types", json.RawMessage(`{"api_token":"t","n":1}`), ini}, {"number", json.RawMessage("42"), ini}, {"invalid", json.RawMessage("{"), ini},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := credentialText(ini, tc.raw); got != tc.want {
				t.Errorf("credentialText(%q) = %q, want %q", tc.raw, got, tc.want)
			}
		})
	}
}
