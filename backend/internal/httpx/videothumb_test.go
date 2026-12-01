package httpx

import (
	"net/http"
	"net/http/httptest"
	"sync/atomic"
	"testing"

	"github.com/go-chi/chi/v5"
)

func TestBunnyThumbs(t *testing.T) {
	const good = "/api/v1/video-thumbs/bunny/759/eb1c4f77-0cda-46be-b47d-1118ad7c2ffe"
	var calls atomic.Int32
	body, code := `{"thumbnail_url":"https://vz-x.b-cdn.net/a/thumbnail_1.jpg"}`, 200
	up := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls.Add(1)
		w.WriteHeader(code)
		_, _ = w.Write([]byte(body))
	}))
	defer up.Close()
	get := func(h http.Handler, path string) *httptest.ResponseRecorder {
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, path, nil))
		return rec
	}
	router := func() http.Handler {
		r := chi.NewRouter()
		r.Method(http.MethodGet, "/api/v1/video-thumbs/bunny/{library}/{video}", newBunnyThumbs(up.URL))
		return r
	}

	h := router()
	for range 3 {
		if rec := get(h, good); rec.Code != http.StatusFound || rec.Header().Get("Location") != "https://vz-x.b-cdn.net/a/thumbnail_1.jpg" {
			t.Fatalf("got %d %q", rec.Code, rec.Header().Get("Location"))
		}
	}
	if calls.Load() != 1 {
		t.Fatalf("want 1 lookup (cached), got %d", calls.Load())
	}
	if rec := get(h, "/api/v1/video-thumbs/bunny/759/not-a-video"); rec.Code != http.StatusNotFound || calls.Load() != 1 {
		t.Fatalf("bad reference: got %d after %d lookups", rec.Code, calls.Load())
	}
	for _, bad := range []struct {
		body string
		code int
	}{{"", 404}, {"{", 200}, {`{"thumbnail_url":"javascript:alert(1)"}`, 200}} {
		body, code = bad.body, bad.code
		if rec := get(router(), good); rec.Code != http.StatusNotFound {
			t.Fatalf("%+v: got %d", bad, rec.Code)
		}
	}
}
