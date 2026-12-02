package signin

import (
	"testing"

	"corvus/control/internal/store"
)

func TestHostLabel(t *testing.T) {
	cases := []struct {
		name, input string
		domains     []string
		want        string
	}{
		{"exact second", "b.example.com", []string{"a.example.com", "b.example.com"}, "b.example.com"},
		{"trim and lower", " Photos.Example.com ", []string{"photos.example.com"}, "photos.example.com"},
		{"fallback first", "other.example.com", []string{"a.example.com", "b.example.com"}, "a.example.com"},
		{"empty name", "", []string{"a.example.com"}, "a.example.com"},
		{"no domains", "anything", nil, "corvus"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := hostLabel(tc.input, &store.ProxyHost{Domains: tc.domains})
			if got != tc.want {
				t.Errorf("hostLabel(%q, %v) = %q, want %q", tc.input, tc.domains, got, tc.want)
			}
		})
	}
}
