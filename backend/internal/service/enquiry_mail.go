package service

import (
	"fmt"
	"html"
	"strings"

	"github.com/lms/backend/internal/dto"
	"github.com/lms/backend/internal/platform/mailer"
)

// enquiryMail builds the email sent to the school for a website enquiry. Everything the visitor typed is escaped.
func enquiryMail(brand string, in dto.LeadInput, course string) (subject, body string) {
	var b strings.Builder
	row := func(label, value string) {
		if value = strings.TrimSpace(value); value != "" {
			fmt.Fprintf(&b, `<p style="margin:0 0 12px"><b>%s</b><br>%s</p>`, label, strings.ReplaceAll(html.EscapeString(value), "\n", "<br>"))
		}
	}
	row("Name", in.Name)
	row("Email", in.Email)
	row("Phone / WhatsApp", in.Phone)
	row("Course", course)
	row("Enquiry", in.Message)
	row("Sent from", orDefault(in.Source, "website"))
	return "New enquiry from " + strings.TrimSpace(in.Name), mailer.Layout(html.EscapeString(brand), "New website enquiry", b.String())
}
