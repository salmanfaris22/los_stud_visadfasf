package service

import (
	"context"
	"crypto/rand"
	"errors"
	"math/big"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/lms/backend/internal/apperr"
	"github.com/lms/backend/internal/auth"
	"github.com/lms/backend/internal/dto"
	"github.com/lms/backend/internal/repository"
)

// MsAgentService links the MS Agent CRM to the LMS.
//
// Flow: the CRM pushes a paying lead (button on its order / payment page) → it waits here as
// "pending" → an admin checks the data and courses and approves → a real student is created and
// enrolled, and the CRM reads back the student code and first password. Every later push updates
// the payment numbers. While money is due, the student's whole account locks after the due day
// (job below); a push that clears the due or moves the due date unlocks it again.
type MsAgentService struct {
	base
	students *StudentService
}

// CrmPush is what the CRM sends for one lead. Money is in paise.
type CrmPush struct {
	LeadID       int64       `json:"lead_id"`
	OrderID      int64       `json:"order_id"`
	OrderCode    string      `json:"order_code"`
	Name         string      `json:"name"`
	Email        string      `json:"email"`
	Phone        string      `json:"phone"`
	Age          int32       `json:"age"`
	Gender       string      `json:"gender"`
	Country      string      `json:"country"`
	StaffName    string      `json:"staff_name"`
	CourseIDs    []uuid.UUID `json:"course_ids"`
	TotalPaise   int64       `json:"total_paise"`
	PaidPaise    int64       `json:"paid_paise"`
	PendingPaise int64       `json:"pending_paise"`
	DueOn        string      `json:"due_on"`
}

// CrmStatus is what the CRM reads back for a lead.
type CrmStatus struct {
	LeadID       int64  `json:"lead_id"`
	ID           string `json:"id"`
	Status       string `json:"status"`
	StudentCode  string `json:"student_code"`
	Email        string `json:"email"`
	TempPassword string `json:"temp_password"`
	Locked       bool   `json:"locked"`
	DueOn        string `json:"due_on"`
	Note         string `json:"note"`
	PushCount    int32  `json:"push_count"`
}

// CrmCourse is one course the CRM can sell.
type CrmCourse struct {
	ID           uuid.UUID `json:"id"`
	Slug         string    `json:"slug"`
	Title        string    `json:"title"`
	Status       string    `json:"status"`
	FeePaise     int64     `json:"fee_paise"`
	ThumbnailURL string    `json:"thumbnail_url"`
}

var ist = func() *time.Location {
	if l, err := time.LoadLocation("Asia/Kolkata"); err == nil {
		return l
	}
	return time.FixedZone("IST", 5*3600+1800)
}()

// overdue: money still due and the due day has fully passed (India time).
func overdue(m repository.MsAgentStudent, now time.Time) bool {
	if m.DueOn == nil || m.TotalPaise <= m.PaidPaise+m.PendingPaise {
		return false
	}
	today := now.In(ist).Format(dateLayout)
	return m.DueOn.Format(dateLayout) < today
}

// ── CRM side (called with the shared CRM key) ──

func (s *MsAgentService) CrmCourses(ctx context.Context) ([]CrmCourse, error) {
	rows, err := s.Q.MsAgentCourses(ctx)
	if err != nil {
		return nil, dbErr(err, "courses")
	}
	out := make([]CrmCourse, 0, len(rows))
	for _, r := range rows {
		fee := r.FeePaise
		if fee <= 0 {
			fee = labelPaise(r.PriceLabel) // most courses only set the shown price
		}
		out = append(out, CrmCourse{ID: r.ID, Slug: r.Slug, Title: r.Title, Status: r.Status, FeePaise: fee, ThumbnailURL: r.ThumbnailUrl})
	}
	return out, nil
}

// labelPaise reads a shown price such as "999", "₹4,999" or "Rs 3999.50" as paise; 0 if none.
func labelPaise(label string) int64 {
	var rupees, frac, fracDigits int64
	seen, dot := false, false
	for _, c := range label {
		switch {
		case c >= '0' && c <= '9':
			seen = true
			if dot {
				if fracDigits < 2 {
					frac = frac*10 + int64(c-'0')
					fracDigits++
				}
			} else {
				rupees = rupees*10 + int64(c-'0')
			}
		case c == ',' && seen && !dot:
		case c == '.' && seen && !dot:
			dot = true
		default:
			if seen {
				goto done
			}
		}
	}
done:
	if fracDigits == 1 {
		frac *= 10
	}
	return rupees*100 + frac
}

func (s *MsAgentService) Push(ctx context.Context, in CrmPush) (CrmStatus, error) {
	in.Name, in.Email, in.Phone = strings.TrimSpace(in.Name), strings.ToLower(strings.TrimSpace(in.Email)), strings.TrimSpace(in.Phone)
	if in.LeadID <= 0 {
		return CrmStatus{}, apperr.Invalid("lead_id is required")
	}
	if in.Name == "" {
		return CrmStatus{}, apperr.Invalid("name is required")
	}
	if in.TotalPaise < 0 || in.PaidPaise < 0 || in.PendingPaise < 0 {
		return CrmStatus{}, apperr.Invalid("amounts can't be negative")
	}
	due, err := parseDate(in.DueOn)
	if err != nil {
		return CrmStatus{}, err
	}
	courses, err := s.knownCourses(ctx, in.CourseIDs)
	if err != nil {
		return CrmStatus{}, err
	}
	var age *int32
	if in.Age > 0 && in.Age < 130 {
		age = &in.Age
	}
	var order *int64
	if in.OrderID > 0 {
		order = &in.OrderID
	}
	cur, err := s.Q.GetMsAgentByLead(ctx, in.LeadID)
	var row repository.MsAgentStudent
	switch {
	case errors.Is(err, pgx.ErrNoRows):
		row, err = s.Q.InsertMsAgent(ctx, repository.InsertMsAgentParams{CrmLeadID: in.LeadID, CrmOrderID: order, OrderCode: in.OrderCode,
			Name: in.Name, Email: in.Email, Phone: in.Phone, Age: age, Gender: in.Gender, Country: in.Country, StaffName: in.StaffName,
			CourseIds: courses, TotalPaise: in.TotalPaise, PaidPaise: in.PaidPaise, PendingPaise: in.PendingPaise, DueOn: due})
		if err == nil {
			s.notifyAdmins(ctx, row)
		}
	case err == nil:
		if cur.Status == "approved" { // the student's own details now live in the LMS; keep the approved courses
			in.Name, in.Email, in.Phone, courses = cur.Name, cur.Email, cur.Phone, cur.CourseIds
		}
		row, err = s.Q.UpdateMsAgentPush(ctx, repository.UpdateMsAgentPushParams{ID: cur.ID, CrmOrderID: order, OrderCode: in.OrderCode,
			Name: in.Name, Email: in.Email, Phone: in.Phone, Age: age, Gender: in.Gender, Country: in.Country, StaffName: in.StaffName,
			CourseIds: courses, TotalPaise: in.TotalPaise, PaidPaise: in.PaidPaise, PendingPaise: in.PendingPaise, DueOn: due})
		if err == nil && cur.Status == "rejected" {
			s.notifyAdmins(ctx, row)
		}
	}
	if err != nil {
		return CrmStatus{}, dbErr(err, "MS Agent student")
	}
	if row, err = s.reconcile(ctx, row); err != nil {
		return CrmStatus{}, err
	}
	return s.crmStatus(ctx, row)
}

// Statuses answers the CRM's poll for many leads at once.
func (s *MsAgentService) Statuses(ctx context.Context, leads []int64) ([]CrmStatus, error) {
	if len(leads) > 500 {
		leads = leads[:500]
	}
	rows, err := s.Q.MsAgentByLeads(ctx, leads)
	if err != nil {
		return nil, dbErr(err, "MS Agent students")
	}
	out := make([]CrmStatus, 0, len(rows))
	for _, r := range rows {
		out = append(out, toCrmStatus(r.MsAgentStudent, str(r.StudentCode)))
	}
	return out, nil
}

func (s *MsAgentService) crmStatus(ctx context.Context, m repository.MsAgentStudent) (CrmStatus, error) {
	code := ""
	if m.StudentID != nil {
		if u, err := s.Q.GetUserByID(ctx, *m.StudentID); err == nil {
			code = str(u.StudentCode)
		}
	}
	return toCrmStatus(m, code), nil
}

func toCrmStatus(m repository.MsAgentStudent, code string) CrmStatus {
	return CrmStatus{LeadID: m.CrmLeadID, ID: m.ID.String(), Status: m.Status, StudentCode: code, Email: m.Email, TempPassword: m.TempPassword,
		Locked: m.Locked, DueOn: dateStr(m.DueOn), Note: m.Note, PushCount: m.PushCount}
}

// knownCourses drops ids that aren't LMS courses, keeping the order and no duplicates.
func (s *MsAgentService) knownCourses(ctx context.Context, ids []uuid.UUID) ([]uuid.UUID, error) {
	if len(ids) == 0 {
		return []uuid.UUID{}, nil
	}
	rows, err := s.Q.CourseTitles(ctx, ids)
	if err != nil {
		return nil, dbErr(err, "courses")
	}
	ok := map[uuid.UUID]bool{}
	for _, r := range rows {
		ok[r.ID] = true
	}
	out := []uuid.UUID{}
	for _, id := range ids {
		if ok[id] {
			out = append(out, id)
			delete(ok, id)
		}
	}
	return out, nil
}

func (s *MsAgentService) notifyAdmins(ctx context.Context, m repository.MsAgentStudent) {
	ids, err := s.Q.UsersWithPermission(ctx, repository.UsersWithPermissionParams{Module: "students", Action: "create"})
	if err != nil || len(ids) == 0 {
		return
	}
	s.notify.Send(ctx, ids, "ms_agent", "New student from MS Agent", m.Name+" is waiting for approval.", "/students?tab=ms-agent")
}

// ── Lock / unlock ──

// reconcile locks or unlocks an approved student's account to match the payment state.
func (s *MsAgentService) reconcile(ctx context.Context, m repository.MsAgentStudent) (repository.MsAgentStudent, error) {
	if m.Status != "approved" || m.StudentID == nil {
		return m, nil
	}
	should := overdue(m, time.Now())
	if should == m.Locked {
		return m, nil
	}
	if err := s.setLocked(ctx, m, should); err != nil {
		return m, err
	}
	m.Locked = should
	return m, nil
}

func (s *MsAgentService) setLocked(ctx context.Context, m repository.MsAgentStudent, lock bool) error {
	status := "active"
	if lock {
		status = "disabled"
	}
	err := s.tx(ctx, func(q *repository.Queries) error {
		if err := q.SetMsAgentUserStatus(ctx, repository.SetMsAgentUserStatusParams{ID: *m.StudentID, Status: status}); err != nil {
			return err
		}
		if lock {
			if err := q.RevokeAllUserTokens(ctx, *m.StudentID); err != nil {
				return err
			}
		}
		return q.SetMsAgentLocked(ctx, repository.SetMsAgentLockedParams{ID: m.ID, Locked: lock})
	})
	if err != nil {
		return dbErr(err, "student lock")
	}
	s.access.Invalidate(m.StudentID)
	if !lock {
		s.notify.Send(ctx, []uuid.UUID{*m.StudentID}, "enrollment", "Your courses are open again", "Thanks for your payment. Keep learning!", "/learn")
	}
	return nil
}

// LockOverdue is the minute job: lock every approved student whose due day has passed.
func (s *MsAgentService) LockOverdue(ctx context.Context) (int, error) {
	rows, err := s.Q.MsAgentToLock(ctx)
	if err != nil {
		return 0, err
	}
	n := 0
	for _, m := range rows {
		if err := s.setLocked(ctx, m, true); err != nil {
			return n, err
		}
		n++
	}
	return n, nil
}

// ── Admin side ──

func (s *MsAgentService) toDTO(ctx context.Context, m repository.MsAgentStudent, code string) dto.MsAgentStudent {
	courses := []dto.CourseTitle{}
	if len(m.CourseIds) > 0 {
		if rows, err := s.Q.CourseTitles(ctx, m.CourseIds); err == nil {
			byID := map[uuid.UUID]string{}
			for _, r := range rows {
				byID[r.ID] = r.Title
			}
			for _, id := range m.CourseIds {
				if t, ok := byID[id]; ok {
					courses = append(courses, dto.CourseTitle{ID: id, Title: t})
				}
			}
		}
	}
	var order int64
	if m.CrmOrderID != nil {
		order = *m.CrmOrderID
	}
	var age int32
	if m.Age != nil {
		age = *m.Age
	}
	due := m.TotalPaise - m.PaidPaise - m.PendingPaise
	if due < 0 {
		due = 0
	}
	return dto.MsAgentStudent{ID: m.ID, CrmLeadID: m.CrmLeadID, CrmOrderID: order, OrderCode: m.OrderCode, Name: m.Name, Email: m.Email, Phone: m.Phone,
		Age: age, Gender: m.Gender, Country: m.Country, StaffName: m.StaffName, Courses: courses, TotalPaise: m.TotalPaise, PaidPaise: m.PaidPaise,
		PendingPaise: m.PendingPaise, DuePaise: due, DueOn: dateStr(m.DueOn), Status: m.Status, StudentID: m.StudentID, StudentCode: code,
		TempPassword: m.TempPassword, Locked: m.Locked, LockedAt: m.LockedAt, Note: m.Note, PushCount: m.PushCount, LastPushAt: m.LastPushAt,
		ReviewedAt: m.ReviewedAt, CreatedAt: m.CreatedAt}
}

func (s *MsAgentService) List(ctx context.Context, f dto.MsAgentFilter) (dto.List[dto.MsAgentStudent], error) {
	rows, err := s.Q.ListMsAgent(ctx, repository.ListMsAgentParams{Status: optStr(f.Status), Q: optStr(f.Q), Lim: f.Lim(), Off: f.Off()})
	if err != nil {
		return dto.List[dto.MsAgentStudent]{}, dbErr(err, "MS Agent students")
	}
	out := make([]dto.MsAgentStudent, 0, len(rows))
	var total int64
	for _, r := range rows {
		total = r.TotalCount
		out = append(out, s.toDTO(ctx, r.MsAgentStudent, str(r.StudentCode)))
	}
	return dto.NewList(out, total, f.PageQuery), nil
}

func (s *MsAgentService) Counts(ctx context.Context) (dto.MsAgentCounts, error) {
	c, err := s.Q.MsAgentCounts(ctx)
	if err != nil {
		return dto.MsAgentCounts{}, dbErr(err, "MS Agent students")
	}
	return dto.MsAgentCounts{Pending: c.Pending, Approved: c.Approved, Locked: c.Locked}, nil
}

func (s *MsAgentService) Get(ctx context.Context, id uuid.UUID) (dto.MsAgentStudent, error) {
	m, err := s.Q.GetMsAgent(ctx, id)
	if err != nil {
		return dto.MsAgentStudent{}, dbErr(err, "MS Agent student")
	}
	st, _ := s.crmStatus(ctx, m)
	return s.toDTO(ctx, m, st.StudentCode), nil
}

// firstPassword is the phone number digits (8+), or a short random code when there is no usable phone.
func firstPassword(phone string) string {
	var b strings.Builder
	for _, r := range phone {
		if r >= '0' && r <= '9' {
			b.WriteRune(r)
		}
	}
	if b.Len() >= 8 {
		return b.String()
	}
	n, _ := rand.Int(rand.Reader, big.NewInt(90000000))
	return "MS" + big.NewInt(0).Add(n, big.NewInt(10000000)).String()
}

func (s *MsAgentService) Approve(ctx context.Context, actor *auth.Principal, id uuid.UUID, in dto.MsAgentApproveInput) (dto.MsAgentStudent, error) {
	m, err := s.Q.GetMsAgent(ctx, id)
	if err != nil {
		return dto.MsAgentStudent{}, dbErr(err, "MS Agent student")
	}
	if m.Status != "pending" {
		return dto.MsAgentStudent{}, apperr.Conflict("this student was already " + m.Status)
	}
	in.Name, in.Email, in.Phone = strings.TrimSpace(in.Name), strings.ToLower(strings.TrimSpace(in.Email)), strings.TrimSpace(in.Phone)
	if in.Email == "" {
		return dto.MsAgentStudent{}, apperr.Invalid("an email is needed to create the student")
	}
	courses, err := s.knownCourses(ctx, in.CourseIDs)
	if err != nil {
		return dto.MsAgentStudent{}, err
	}
	if len(courses) == 0 {
		return dto.MsAgentStudent{}, apperr.Invalid("assign at least one course")
	}
	enroll := make([]dto.EnrollInput, 0, len(courses))
	for _, c := range courses {
		enroll = append(enroll, dto.EnrollInput{CourseID: c})
	}

	var studentID uuid.UUID
	password := ""
	existing, err := s.Q.GetUserByEmail(ctx, in.Email)
	switch {
	case err == nil && existing.Kind != auth.KindStudent:
		return dto.MsAgentStudent{}, apperr.Conflict("this email belongs to a staff account")
	case err == nil: // already a student: link and add the courses, keep their password
		studentID = existing.ID
		for _, e := range enroll {
			if _, err := s.students.Enroll(ctx, actor, studentID, e); err != nil {
				return dto.MsAgentStudent{}, err
			}
		}
	case errors.Is(err, pgx.ErrNoRows):
		password = in.Password
		if password == "" {
			password = firstPassword(in.Phone)
		}
		d, err := s.students.Create(ctx, actor, dto.StudentInput{Name: in.Name, Email: in.Email, Phone: in.Phone, Password: password, Enrollments: enroll})
		if err != nil {
			return dto.MsAgentStudent{}, err
		}
		studentID = d.Student.ID
	default:
		return dto.MsAgentStudent{}, dbErr(err, "student")
	}

	m, err = s.Q.ApproveMsAgent(ctx, repository.ApproveMsAgentParams{ID: id, StudentID: &studentID, TempPassword: password, CourseIds: courses,
		Name: in.Name, Email: in.Email, Phone: in.Phone, ReviewedBy: &actor.ID})
	if err != nil {
		return dto.MsAgentStudent{}, dbErr(err, "MS Agent student")
	}
	if m, err = s.reconcile(ctx, m); err != nil {
		return dto.MsAgentStudent{}, err
	}
	s.audit.Log(ctx, actor, "approve", "ms_agent_student", m.ID, map[string]any{"lead": m.CrmLeadID, "student": studentID})
	return s.Get(ctx, id)
}

func (s *MsAgentService) Reject(ctx context.Context, actor *auth.Principal, id uuid.UUID, note string) (dto.MsAgentStudent, error) {
	m, err := s.Q.RejectMsAgent(ctx, repository.RejectMsAgentParams{ID: id, Note: strings.TrimSpace(note), ReviewedBy: &actor.ID})
	if errors.Is(err, pgx.ErrNoRows) {
		return dto.MsAgentStudent{}, apperr.Conflict("only pending students can be rejected")
	}
	if err != nil {
		return dto.MsAgentStudent{}, dbErr(err, "MS Agent student")
	}
	s.audit.Log(ctx, actor, "reject", "ms_agent_student", m.ID, map[string]any{"lead": m.CrmLeadID, "note": note})
	return s.Get(ctx, id)
}

// SetLock lets an admin lock or unlock by hand (the next push or the job may change it again).
func (s *MsAgentService) SetLock(ctx context.Context, actor *auth.Principal, id uuid.UUID, lock bool) (dto.MsAgentStudent, error) {
	m, err := s.Q.GetMsAgent(ctx, id)
	if err != nil {
		return dto.MsAgentStudent{}, dbErr(err, "MS Agent student")
	}
	if m.Status != "approved" || m.StudentID == nil {
		return dto.MsAgentStudent{}, apperr.Invalid("approve the student first")
	}
	if m.Locked != lock {
		if err := s.setLocked(ctx, m, lock); err != nil {
			return dto.MsAgentStudent{}, err
		}
	}
	s.audit.Log(ctx, actor, map[bool]string{true: "lock", false: "unlock"}[lock], "ms_agent_student", m.ID, nil)
	return s.Get(ctx, id)
}

func (s *MsAgentService) SetCourseListed(ctx context.Context, actor *auth.Principal, id uuid.UUID, listed bool) error {
	n, err := s.Q.SetCourseMsAgent(ctx, repository.SetCourseMsAgentParams{ID: id, Listed: listed})
	if err != nil {
		return dbErr(err, "course")
	}
	if n == 0 {
		return apperr.NotFound("course")
	}
	s.audit.Log(ctx, actor, "ms_agent_listed", "course", id, map[string]bool{"listed": listed})
	return nil
}
