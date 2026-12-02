package auth

import (
	"net/url"
	"strings"
	"testing"
)

func TestTOTPURL(t *testing.T) {
	raw := TOTPURL("Corvus", "anna@photos.example.com", "SECRET")
	u, err := url.Parse(raw)
	if err != nil {
		t.Fatal(err)
	}
	if u.Scheme != "otpauth" || u.Host != "totp" || u.Path != "/Corvus:anna@photos.example.com" {
		t.Fatalf("unexpected URI: %s", raw)
	}
	q := u.Query()
	for key, want := range map[string]string{"secret": "SECRET", "issuer": "Corvus", "algorithm": "SHA1", "digits": "6", "period": "30"} {
		if q.Get(key) != want {
			t.Errorf("%s = %q, want %q", key, q.Get(key), want)
		}
	}
	escaped := TOTPURL("Corvus", "a b/c", "S")
	if !strings.Contains(escaped, "a%20b%2Fc") {
		t.Errorf("account was not escaped: %s", escaped)
	}
}
