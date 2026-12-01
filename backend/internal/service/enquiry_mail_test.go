package service

import (
	"strings"
	"testing"

	"github.com/lms/backend/internal/dto"
)

func TestEnquiryMail(t *testing.T) {
	subject, body := enquiryMail("MS Ai School", dto.LeadInput{Name: "Anu", Email: "anu@example.com", Phone: "9000000001",
		Message: "Hi <script>x</script>\nWhen is the next batch?"}, "AI Video Editing")
	if subject != "New enquiry from Anu" {
		t.Fatalf("subject %q", subject)
	}
	for _, want := range []string{"anu@example.com", "9000000001", "AI Video Editing", "&lt;script&gt;x&lt;/script&gt;<br>When"} {
		if !strings.Contains(body, want) {
			t.Errorf("body is missing %q", want)
		}
	}
	if strings.Contains(body, "<script>") {
		t.Error("visitor HTML must be escaped")
	}
}
