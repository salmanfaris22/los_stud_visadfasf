package dto

import (
	"time"

	"github.com/google/uuid"
)

// MsAgentStudent is a paying student pushed from the MS Agent CRM, waiting for (or past) admin approval.
type MsAgentStudent struct {
	ID           uuid.UUID     `json:"id"`
	CrmLeadID    int64         `json:"crm_lead_id"`
	CrmOrderID   int64         `json:"crm_order_id"`
	OrderCode    string        `json:"order_code"`
	Name         string        `json:"name"`
	Email        string        `json:"email"`
	Phone        string        `json:"phone"`
	Age          int32         `json:"age"`
	Gender       string        `json:"gender"`
	Country      string        `json:"country"`
	StaffName    string        `json:"staff_name"`
	Courses      []CourseTitle `json:"courses" doc:"Courses requested by the CRM (or assigned at approval)"`
	TotalPaise   int64         `json:"total_paise"`
	PaidPaise    int64         `json:"paid_paise" doc:"Verified in the CRM"`
	PendingPaise int64         `json:"pending_paise" doc:"Recorded in the CRM, not yet verified"`
	DuePaise     int64         `json:"due_paise"`
	DueOn        string        `json:"due_on" doc:"Next payment date (YYYY-MM-DD); the account locks after this day while money is due"`
	Status       string        `json:"status" enum:"pending,approved,rejected"`
	StudentID    *uuid.UUID    `json:"student_id"`
	StudentCode  string        `json:"student_code"`
	TempPassword string        `json:"temp_password" doc:"First password given at approval (the phone number by default)"`
	Locked       bool          `json:"locked"`
	LockedAt     *time.Time    `json:"locked_at"`
	Note         string        `json:"note"`
	PushCount    int32         `json:"push_count"`
	LastPushAt   time.Time     `json:"last_push_at"`
	ReviewedAt   *time.Time    `json:"reviewed_at"`
	CreatedAt    time.Time     `json:"created_at"`
}

type CourseTitle struct {
	ID    uuid.UUID `json:"id"`
	Title string    `json:"title"`
}

type MsAgentCounts struct {
	Pending  int32 `json:"pending"`
	Approved int32 `json:"approved"`
	Locked   int32 `json:"locked"`
}

// MsAgentApproveInput turns a pushed student into a real student. Name, email and courses can be corrected first.
type MsAgentApproveInput struct {
	Name      string      `json:"name" minLength:"2" maxLength:"120"`
	Email     string      `json:"email" format:"email" maxLength:"200"`
	Phone     string      `json:"phone,omitempty" maxLength:"30"`
	Password  string      `json:"password,omitempty" maxLength:"200" doc:"Empty = the phone number digits"`
	CourseIDs []uuid.UUID `json:"course_ids,omitempty" maxItems:"50"`
}

type MsAgentFilter struct {
	PageQuery
	Status string
	Q      string
}
