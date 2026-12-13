package plugin

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"errors"
	"os"
	"path/filepath"
	"runtime"
	"strings"
)

// A per-installation HMAC prevents a log reader from testing guesses against
// short, human-chosen client keys. Never substitute a plain hash on failure.
func loadClientKeySecret(dir string) ([]byte, error) {
	path := filepath.Join(dir, ".client-key-hmac")
	info, err := os.Lstat(path)
	if errors.Is(err, os.ErrNotExist) {
		secret := make([]byte, sha256.Size)
		rand.Read(secret)
		f, err := os.CreateTemp(dir, ".client-key-hmac-*")
		if err != nil {
			return nil, err
		}
		defer os.Remove(f.Name())
		_, err = f.Write(secret)
		if err == nil {
			err = f.Sync()
		}
		if err = errors.Join(err, f.Close()); err != nil {
			return nil, err
		}
		// Publish only a complete file, never replacing a concurrent creator.
		if err := os.Link(f.Name(), path); err == nil {
			return secret, nil
		} else if !errors.Is(err, os.ErrExist) {
			return nil, err
		}
		info, err = os.Lstat(path)
	}
	if err != nil {
		return nil, err
	}
	if !info.Mode().IsRegular() || info.Size() != sha256.Size || (runtime.GOOS != "windows" && info.Mode().Perm()&0o077 != 0) {
		return nil, errors.New("invalid client key HMAC file or permissions")
	}
	secret, err := os.ReadFile(path)
	if err != nil || len(secret) != sha256.Size {
		return nil, errors.New("cannot read client key HMAC file")
	}
	return secret, nil
}

func (ps *pluginState) clientKeyTag(key string) string {
	if len(ps.clientKeySecret) == 0 || strings.TrimSpace(key) == "" {
		return ""
	}
	mac := hmac.New(sha256.New, ps.clientKeySecret)
	mac.Write([]byte(key))
	return base64.RawURLEncoding.EncodeToString(mac.Sum(nil)[:9])
}
