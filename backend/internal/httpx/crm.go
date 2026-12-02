package httpx

import (
	"crypto/subtle"
	"encoding/json"
	"net/http"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"

	"github.com/lms/backend/internal/service"
)

// MS Agent CRM link: machine-to-machine JSON routes, guarded by the shared CRM_API_KEY
// sent in the X-CRM-Key header. Off (404) when the key isn't set.
func (h *routes) crmRoutes(r chi.Router) {
	r.Route("/api/v1/crm", func(r chi.Router) {
		r.Use(h.crmKey)
		r.Get("/courses", h.crmCourses)
		r.Post("/students", h.crmPush)
		r.Get("/students", h.crmStatuses)
	})
}

func (h *routes) crmKey(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		want := h.cfg.CRMAPIKey
		if want == "" {
			http.NotFound(w, r)
			return
		}
		got := r.Header.Get("X-CRM-Key")
		if subtle.ConstantTimeCompare([]byte(got), []byte(want)) != 1 {
			writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "bad CRM key"})
			return
		}
		next.ServeHTTP(w, r)
	})
}

func writeJSON(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(v)
}

func fail(w http.ResponseWriter, err error) {
	writeJSON(w, status(err), map[string]string{"error": message(err)})
}

func (h *routes) crmCourses(w http.ResponseWriter, r *http.Request) {
	out, err := h.s.MsAgent.CrmCourses(r.Context())
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"courses": out})
}

func (h *routes) crmPush(w http.ResponseWriter, r *http.Request) {
	var in service.CrmPush
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 64<<10)).Decode(&in); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "bad JSON: " + err.Error()})
		return
	}
	out, err := h.s.MsAgent.Push(r.Context(), in)
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, http.StatusOK, out)
}

func (h *routes) crmStatuses(w http.ResponseWriter, r *http.Request) {
	var leads []int64
	for _, p := range strings.Split(r.URL.Query().Get("leads"), ",") {
		if n, err := strconv.ParseInt(strings.TrimSpace(p), 10, 64); err == nil && n > 0 {
			leads = append(leads, n)
		}
	}
	if len(leads) == 0 {
		writeJSON(w, http.StatusOK, map[string]any{"students": []any{}})
		return
	}
	out, err := h.s.MsAgent.Statuses(r.Context(), leads)
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"students": out})
}
