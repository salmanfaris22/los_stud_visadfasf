package httpx

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"

	"github.com/go-chi/chi/v5"

	"github.com/lms/backend/internal/service"
)

const (
	bunnyOEmbed   = "https://video.bunnycdn.com/OEmbed"
	thumbTTL      = time.Hour       // a changed thumbnail shows up within the hour
	thumbErrorTTL = 2 * time.Minute // retry soon when Bunny is down or the video is still processing
	thumbCacheMax = 5000
)

// bunnyThumbs finds the thumbnail of a Bunny Stream video. Its address has a per-library CDN host and
// a per-video file name, so it can't be built from the reference: Bunny's public oEmbed API (no key) tells us.
type bunnyThumbs struct {
	endpoint string
	client   *http.Client
	slots    chan struct{} // limits how many lookups run at once

	mu    sync.Mutex
	cache map[string]thumbEntry
}

type thumbEntry struct {
	url   string // empty = lookup failed
	until time.Time
}

func newBunnyThumbs(endpoint string) *bunnyThumbs {
	return &bunnyThumbs{endpoint: endpoint, client: &http.Client{Timeout: 8 * time.Second}, slots: make(chan struct{}, 8), cache: map[string]thumbEntry{}}
}

// ServeHTTP redirects /api/v1/video-thumbs/bunny/{library}/{video} to the image on Bunny's CDN.
func (b *bunnyThumbs) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	ref, err := service.ParseVideoRef(service.ProviderBunny, chi.URLParam(r, "library")+"/"+chi.URLParam(r, "video"))
	if err != nil {
		http.NotFound(w, r)
		return
	}
	link := b.lookup(r.Context(), ref)
	if link == "" {
		w.Header().Set("Cache-Control", "no-store")
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Cache-Control", "public, max-age=3600")
	http.Redirect(w, r, link, http.StatusFound)
}

func (b *bunnyThumbs) get(ref string) (string, bool) {
	b.mu.Lock()
	defer b.mu.Unlock()
	e, ok := b.cache[ref]
	return e.url, ok && time.Now().Before(e.until)
}

func (b *bunnyThumbs) lookup(ctx context.Context, ref string) string {
	if link, ok := b.get(ref); ok {
		return link
	}
	select {
	case b.slots <- struct{}{}:
		defer func() { <-b.slots }()
	case <-ctx.Done():
		return ""
	}
	if link, ok := b.get(ref); ok { // another request found it while this one waited
		return link
	}
	link, err := b.fetch(ctx, ref)
	if ctx.Err() != nil { // the visitor left: that says nothing about the video
		return ""
	}
	ttl := thumbTTL
	if err != nil {
		link, ttl = "", thumbErrorTTL
	}
	b.mu.Lock()
	defer b.mu.Unlock()
	if len(b.cache) >= thumbCacheMax {
		b.cache = map[string]thumbEntry{}
	}
	b.cache[ref] = thumbEntry{url: link, until: time.Now().Add(ttl)}
	return link
}

func (b *bunnyThumbs) fetch(ctx context.Context, ref string) (string, error) {
	q := url.Values{"url": {"https://iframe.mediadelivery.net/embed/" + ref}}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, b.endpoint+"?"+q.Encode(), nil)
	if err != nil {
		return "", err
	}
	res, err := b.client.Do(req)
	if err != nil {
		return "", err
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		return "", errors.New("bunny oembed: " + res.Status)
	}
	var out struct {
		ThumbnailURL string `json:"thumbnail_url"`
	}
	if err := json.NewDecoder(io.LimitReader(res.Body, 64<<10)).Decode(&out); err != nil {
		return "", err
	}
	if !strings.HasPrefix(out.ThumbnailURL, "https://") {
		return "", errors.New("bunny oembed: no thumbnail")
	}
	return out.ThumbnailURL, nil
}
