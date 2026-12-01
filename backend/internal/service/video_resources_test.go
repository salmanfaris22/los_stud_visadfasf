package service

import (
	"testing"

	"github.com/lms/backend/internal/dto"
)

func TestCleanResources(t *testing.T) {
	got, err := cleanResources([]dto.VideoResource{
		{Title: "  Slides ", URL: " https://example.com/slides.pdf ", Kind: "file"},
		{Title: "Prompt pack", URL: "http://example.com/p", Kind: ""},
		{Title: "Template", URL: "/api/v1/files/3f2b8c1e-9d4a-4c7b-8e2f-1a2b3c4d5e6f", Kind: "file"},
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if got[0].Title != "Slides" || got[0].URL != "https://example.com/slides.pdf" || got[0].Kind != "file" {
		t.Errorf("first resource not trimmed: %+v", got[0])
	}
	if got[1].Kind != "link" {
		t.Errorf("empty kind should become link, got %q", got[1].Kind)
	}

	for _, bad := range []dto.VideoResource{
		{Title: "x", URL: "javascript:alert(1)"},
		{Title: "x", URL: "data:text/html,hi"},
		{Title: "x", URL: "/relative/path"},
		{Title: "x", URL: "/api/v1/files/not-a-uuid"},
		{Title: "x", URL: "/api/v1/files/3f2b8c1e-9d4a-4c7b-8e2f-1a2b3c4d5e6f/../../admin"},
		{Title: "", URL: "https://example.com"},
		{Title: "x", URL: "   "},
	} {
		if _, err := cleanResources([]dto.VideoResource{bad}); err == nil {
			t.Errorf("expected %+v to be rejected", bad)
		}
	}
}

func TestParseResources(t *testing.T) {
	if got := parseResources([]byte(`[{"title":"a","url":"https://x.io","kind":"link"}]`)); len(got) != 1 || got[0].Title != "a" {
		t.Errorf("parse failed: %+v", got)
	}
	if got := parseResources([]byte(`not json`)); got == nil || len(got) != 0 {
		t.Errorf("bad JSON should give an empty list, got %+v", got)
	}
}
