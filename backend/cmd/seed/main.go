// Command seed creates the built-in roles, the super admin, batch types and default website
// content. With -demo it also adds a mentor, students, two courses with videos, tasks, a quiz,
// batches, a live session, an announcement, a blog post and a lead. Safe to run repeatedly.
package main

import (
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"log"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	dbfiles "github.com/lms/backend/db"
	"github.com/lms/backend/internal/auth"
	"github.com/lms/backend/internal/config"
	"github.com/lms/backend/internal/platform/secure"
	"github.com/lms/backend/internal/repository"
	"github.com/lms/backend/internal/service"
)

var (
	ctx = context.Background()
	q   *repository.Queries
)

func main() {
	demo := flag.Bool("demo", false, "also create demo courses, students and activity")
	flag.Parse()
	cfg, err := config.Load()
	must(err)
	must(dbfiles.Up(cfg.DatabaseURL))
	pool, err := pgxpool.New(ctx, cfg.DatabaseURL)
	must(err)
	defer pool.Close()
	q = repository.New(pool)

	all := map[string][]string{}
	for _, m := range auth.Modules {
		all[m.Key] = auth.Actions
	}
	adminRole := role("Admin", "Full access to everything", false, all)
	mentorRole := role("Mentor", "Teaches assigned courses and batches: content, reviews, live classes, attendance", true, auth.MentorDefaults)
	role("Content Manager", "Builds courses, quizzes and the website", false, map[string][]string{
		"courses": auth.Actions, "quizzes": auth.Actions, "cms": auth.Actions, "blog": auth.Actions, "comments": {"view", "edit"}, "batches": {"view"},
	})
	role("Counsellor", "Handles enquiries and enrolls students", false, map[string][]string{
		"leads": auth.Actions, "students": {"view", "create", "edit"}, "courses": {"view"}, "batches": {"view"},
	})
	admin := user(auth.KindStaff, cfg.SeedAdminEmail, cfg.SeedAdminPassword, "Super Admin", true)
	_ = q.AddUserRole(ctx, repository.AddUserRoleParams{UserID: admin.ID, RoleID: adminRole.ID})

	online := batchType("Online", false, "#6366f1")
	offline := batchType("Offline", true, "#f59e0b")
	cms()
	fmt.Println("✔ roles, super admin, batch types and website content ready")
	fmt.Printf("  admin login: %s / %s\n", cfg.SeedAdminEmail, cfg.SeedAdminPassword)

	if *demo {
		seedDemo(admin, mentorRole, online, offline)
	}
}

func must(err error) {
	if err != nil {
		log.Fatal(err)
	}
}

func role(name, desc string, scoped bool, perms map[string][]string) repository.Role {
	r, err := q.GetRoleByName(ctx, name)
	if errors.Is(err, pgx.ErrNoRows) {
		r, err = q.CreateRole(ctx, repository.CreateRoleParams{Name: name, Description: desc, Scoped: scoped, SalesScope: auth.SalesAll, IsSystem: name == "Admin" || name == "Mentor"})
		must(err)
		must(service.SaveRolePermissions(ctx, q, r.ID, perms))
	}
	must(err)
	return r
}

func user(kind, email, password, name string, super bool) repository.User {
	u, err := q.GetUserByEmail(ctx, email)
	if errors.Is(err, pgx.ErrNoRows) {
		hash, herr := secure.HashPassword(password)
		must(herr)
		u, err = q.CreateUser(ctx, repository.CreateUserParams{Kind: kind, Email: email, PasswordHash: &hash, Name: name, IsSuperAdmin: super, Status: "active"})
	}
	must(err)
	return u
}

func batchType(name string, offline bool, color string) repository.BatchType {
	t, err := q.GetBatchTypeByName(ctx, name)
	if errors.Is(err, pgx.ErrNoRows) {
		t, err = q.CreateBatchType(ctx, repository.CreateBatchTypeParams{Name: name, IsOffline: offline, Color: color})
	}
	must(err)
	return t
}

func block(key string, v any) {
	raw, err := json.Marshal(v)
	must(err)
	must(q.InsertCMSBlockIfMissing(ctx, repository.InsertCMSBlockIfMissingParams{Key: key, Data: raw}))
}

func cms() {
	block("hero", map[string]any{
		"badge":     "Admissions open · New batches every month",
		"title":     "The academy for AI creators",
		"highlight": "AI creators",
		"subtitle":  "Master AI video production, editing, digital marketing, design and automation with structured courses, live classes, mentor-reviewed projects and certificates.",
		"cta_text":  "Explore courses", "cta_link": "/courses",
		"secondary_text": "Talk to us", "secondary_link": "/contact",
	})
	block("stats", map[string]any{"items": []map[string]string{
		{"value": "6", "label": "Creative programs"}, {"value": "Live", "label": "Classes every week"}, {"value": "Mentor", "label": "Reviewed projects"}, {"value": "QR", "label": "Verified certificates"},
	}})
	block("features", map[string]any{"title": "Why learn at MS Ai School", "items": []map[string]string{
		{"icon": "play", "title": "Bite-size video lessons", "body": "Short, focused lessons with a playlist, resources and Q&A under every video."},
		{"icon": "check", "title": "Projects reviewed by mentors", "body": "Submit your reel, ad or design. Get marks, feedback and approval."},
		{"icon": "video", "title": "Live creative sessions", "body": "Build alongside mentors on live calls, and catch up with recordings."},
		{"icon": "chart", "title": "Track your progress", "body": "See which projects are done and what to create next."},
		{"icon": "award", "title": "Verified certificates", "body": "Every certificate has a QR code clients and employers can verify."},
		{"icon": "users", "title": "Online & offline batches", "body": "Learn from home or join a classroom batch near you."},
	}})
	block("how", map[string]any{"title": "How it works", "steps": []map[string]string{
		{"title": "Pick a program", "body": "Choose video production, editing, marketing, design, voice or automation."}, {"title": "Watch & create", "body": "Watch a short lesson, then make the project with AI tools."},
		{"title": "Get feedback", "body": "Mentors review your work and help you level it up."}, {"title": "Get certified", "body": "Finish every project to unlock your certificate."},
	}})
	block("testimonials", map[string]any{"items": []map[string]string{
		{"name": "Aisha K.", "role": "Content creator", "quote": "I now script, voice and edit a reel in under an hour. The mentor feedback made the difference."},
		{"name": "Rahul M.", "role": "Freelance video editor", "quote": "The AI editing workflow doubled how many client videos I can deliver each week."},
		{"name": "Neha S.", "role": "Marketing executive", "quote": "Our page finally posts every day: the automation track set it up for us."},
	}})
	block("faqs", map[string]any{"items": []map[string]string{
		{"q": "Do I need editing or design experience?", "a": "No. Every track starts from the basics, and AI tools do much of the heavy lifting."},
		{"q": "Which tools will I use?", "a": "Tools like Claude, ChatGPT, ElevenLabs, Gemini, Canva and n8n. Each lesson shows exactly what to use and why."},
		{"q": "Do I need a powerful computer?", "a": "No. Most tools run in the browser, so a normal laptop is enough."},
		{"q": "How are projects reviewed?", "a": "Mentors check every submission, give marks and feedback, and approve it or ask you to improve it."},
		{"q": "Will I get a certificate?", "a": "Yes. Finish every project in a course and your certificate is issued automatically."},
	}})
	block("cta", map[string]any{"title": "Start creating with AI", "subtitle": "Join the next batch and build a portfolio of real AI projects with mentor support.", "button_text": "Get started", "button_link": "/register"})
	block("footer", map[string]any{"about": "MS Ai School teaches AI video production, editing, digital marketing and reel automation through hands-on projects.",
		"email": "msaischoolofficial@gmail.com", "phone": "+91 79941 40707", "address": "Phase 1, First Floor, HiLITE Business Park", "instagram": "https://www.instagram.com/ms.aischool/"})
}

func seedDemo(admin repository.User, mentorRole repository.Role, online, offline repository.BatchType) {
	mentor := user(auth.KindStaff, "mentor@lms.local", "Mentor@12345", "Maya Mentor", false)
	_ = q.AddUserRole(ctx, repository.AddUserRoleParams{UserID: mentor.ID, RoleID: mentorRole.ID})
	students := []repository.User{
		user(auth.KindStudent, "student@lms.local", "Student@12345", "Arjun Student", false),
		user(auth.KindStudent, "priya@lms.local", "Student@12345", "Priya Nair", false),
		user(auth.KindStudent, "rahul@lms.local", "Student@12345", "Rahul Menon", false),
	}

	// Demo courses: the AI creative tracks. Lesson videos are placeholder links; replace them in admin.
	goCourse := course("ai-reel-automation", "AI Reel Automation Masterclass", "Script, voice, edit and schedule 30 reels a month with AI", "AI Reel Automation", admin.ID,
		[]string{"Write hooks and scripts with Claude", "Clone your voice with ElevenLabs", "Edit reels fast with templates", "Auto-post and reply to DMs with n8n"})
	nextCourse := course("ai-video-production", "AI Video Production", "From idea to finished ad with AI scripts, visuals and voice", "AI Video Production", admin.ID,
		[]string{"Plan a video with AI", "Generate scenes and b-roll", "Add an AI voiceover", "Deliver a 30-second ad"})
	editCourse := course("ai-video-editing", "AI Video Editing Pro", "Captions, b-roll, clean audio and hooks, edited faster with AI", "AI Video Editing", admin.ID,
		[]string{"Auto-captions that pop", "AI b-roll and cutaways", "Clean audio in one click", "Hooks that hold attention"})
	mktCourse := course("ai-digital-marketing", "AI Digital Marketing", "Plan campaigns, write ads and grow pages with AI", "AI Digital Marketing", admin.ID,
		[]string{"Research trends with AI", "Write ads that convert", "A 30-day content calendar", "Read your numbers and improve"})
	_ = q.AddCourseMentors(ctx, repository.AddCourseMentorsParams{CourseID: goCourse.ID, UserIds: []uuid.UUID{mentor.ID}})

	v1 := video(goCourse.ID, "Your first AI reel in 10 minutes", "youtube", "https://www.youtube.com/watch?v=446E-r0rXHI", 140, true)
	v2 := video(goCourse.ID, "Clone your voice with ElevenLabs", "youtube", "https://youtu.be/un6ZyFkqFKo", 25200, false)
	v3 := video(goCourse.ID, "Plan a month of reels (Vimeo)", "vimeo", "https://vimeo.com/1084537", 597, false)
	n1 := video(nextCourse.ID, "From idea to storyboard with AI", "youtube", "https://www.youtube.com/watch?v=Sklc_fQBmcs", 750, true)
	video(nextCourse.ID, "Generate scenes and b-roll", "youtube", "https://www.youtube.com/watch?v=Tn6-PIqc4UM", 140, false)
	video(editCourse.ID, "Auto-captions that pop", "youtube", "https://www.youtube.com/watch?v=Tn6-PIqc4UM", 140, true)
	video(mktCourse.ID, "Research trends with Perplexity", "youtube", "https://www.youtube.com/watch?v=Sklc_fQBmcs", 750, true)

	due := time.Now().AddDate(0, 0, 7)
	t1 := task(v1.ID, "Make your first AI reel", "Write a hook with Claude, make a 15-second reel and share a screenshot of your edit.", []string{"image", "link"}, nil)
	t2 := task(v2.ID, "Record an AI voiceover", "Clone your voice and voice a 30-second script. Share the audio file or a Drive link.", []string{"link", "file", "text"}, &due)
	task(v3.ID, "Plan your content month", "Make a 30-day reel plan in Notion. Upload a PDF or share a Google Drive link.", []string{"file", "drive", "text"}, &due)
	task(n1.ID, "Storyboard a 30-second ad", "Storyboard a product ad with AI and share the link.", []string{"link"}, nil)

	goBatch := batch(goCourse.ID, online.ID, "Reels — Online Jan 2027", "Mon, Wed, Fri · 7–9 PM IST", "")
	kochi := batch(goCourse.ID, offline.ID, "Reels — Kochi Classroom", "Sat & Sun · 10 AM–1 PM", "Infopark, Kochi")
	_ = q.AddBatchMentors(ctx, repository.AddBatchMentorsParams{BatchID: goBatch.ID, UserIds: []uuid.UUID{mentor.ID}})
	enroll(students[0].ID, goCourse.ID, &goBatch.ID, admin.ID)
	enroll(students[1].ID, goCourse.ID, &kochi.ID, admin.ID)
	enroll(students[2].ID, goCourse.ID, &goBatch.ID, admin.ID)
	enroll(students[0].ID, nextCourse.ID, nil, admin.ID)

	// Arjun: task 1 approved, task 2 waiting for review.
	if _, err := q.LatestSubmission(ctx, repository.LatestSubmissionParams{TaskID: t1.ID, StudentID: students[0].ID}); errors.Is(err, pgx.ErrNoRows) {
		s1, err := q.CreateSubmission(ctx, repository.CreateSubmissionParams{TaskID: t1.ID, StudentID: students[0].ID})
		must(err)
		_, err = q.AddSubmissionItem(ctx, repository.AddSubmissionItemParams{SubmissionID: s1.ID, Kind: "link", Content: "https://drive.google.com/example-first-reel"})
		must(err)
		marks := int32(9)
		_, err = q.ReviewSubmission(ctx, repository.ReviewSubmissionParams{ID: s1.ID, Status: "approved", Marks: &marks, Feedback: "Strong hook and clean cuts. Nice start!", ReviewedBy: &mentor.ID})
		must(err)
		s2, err := q.CreateSubmission(ctx, repository.CreateSubmissionParams{TaskID: t2.ID, StudentID: students[0].ID})
		must(err)
		_, err = q.AddSubmissionItem(ctx, repository.AddSubmissionItemParams{SubmissionID: s2.ID, Kind: "link", Content: "https://drive.google.com/example-voiceover"})
		must(err)
		_, err = q.CreateTaskComment(ctx, repository.CreateTaskCommentParams{TaskID: t2.ID, StudentID: students[0].ID, AuthorID: students[0].ID, Body: "Should I add background music too?"})
		must(err)
	}

	// Quiz under the first reel lesson.
	if qs, _ := q.ListVideoQuizzes(ctx, v1.ID); len(qs) == 0 {
		quiz, err := q.CreateQuiz(ctx, repository.CreateQuizParams{VideoID: v1.ID, Title: "Reel basics check", Description: "Five quick questions", PassPct: 60, TimeLimitMinutes: 10, MaxAttempts: 3})
		must(err)
		questions := []struct {
			body    string
			options []string
			correct int
		}{
			{"What is the best aspect ratio for a reel?", []string{"9:16", "16:9", "4:3", "1:1"}, 0},
			{"Where should the hook go?", []string{"At the end", "In the first 3 seconds", "In the caption only", "In the middle"}, 1},
			{"Which tool clones your voice?", []string{"Canva", "Notion", "ElevenLabs", "Perplexity"}, 2},
			{"What helps people watch without sound?", []string{"Longer intros", "Burned-in captions", "Higher bitrate", "A watermark"}, 1},
			{"Which tool can auto-post on a schedule?", []string{"n8n", "Gemini", "ElevenLabs", "Notion"}, 0},
		}
		for i, qq := range questions {
			row, err := q.CreateQuizQuestion(ctx, repository.CreateQuizQuestionParams{QuizID: quiz.ID, Position: int32(i), Body: qq.body, Points: 1})
			must(err)
			for j, o := range qq.options {
				_, err := q.CreateQuizOption(ctx, repository.CreateQuizOptionParams{QuestionID: row.ID, Position: int32(j), Body: o, IsCorrect: j == qq.correct})
				must(err)
			}
		}
	}

	// Live class tomorrow for the online batch.
	if list, _ := q.ListLiveSessions(ctx, repository.ListLiveSessionsParams{Lim: 1}); len(list) == 0 {
		start := time.Now().Add(24 * time.Hour).Truncate(time.Hour)
		ls, err := q.CreateLiveSession(ctx, repository.CreateLiveSessionParams{Title: "Live: Edit a reel with AI", Description: "Script, voice and edit a reel together, start to finish.",
			MeetUrl: "https://meet.google.com/abc-defg-hij", StartsAt: start, EndsAt: start.Add(90 * time.Minute), HostID: &mentor.ID, CreatedBy: &admin.ID})
		must(err)
		must(q.AddLiveTarget(ctx, repository.AddLiveTargetParams{SessionID: ls.ID, TargetType: "batch", TargetID: goBatch.ID}))
		_, err = q.CreateAnnouncement(ctx, repository.CreateAnnouncementParams{Title: "Welcome to the Reels batch!", Body: "Watch the first lesson and make your first AI reel before Friday's live class.",
			TargetType: "course", TargetID: &goCourse.ID, Pinned: true, AuthorID: &admin.ID})
		must(err)
		_, err = q.CreateBlogPost(ctx, repository.CreateBlogPostParams{Slug: "ai-reels-in-2027", Title: "Why every creator needs AI in 2027", Excerpt: "Script, voice and edit in a fraction of the time.",
			Content: "## AI writes the first draft\n\nHooks, scripts and captions in seconds, so you spend time on ideas.\n\n## AI speaks for you\n\nA cloned voice means you can post daily without recording daily.\n\n## AI posts for you\n\nAutomations schedule reels and reply to DMs while you create.",
			Tags: []string{"ai", "reels", "creators"}, Status: "published", AuthorID: &admin.ID})
		must(err)
		_, err = q.CreateLead(ctx, repository.CreateLeadParams{Name: "Fathima", Email: "fathima@example.com", Phone: "+91 98765 43210", CourseID: &goCourse.ID, Message: "Is there a weekend batch?", Source: "website"})
		must(err)
	}
	fmt.Println("✔ demo data ready")
	fmt.Println("  mentor:  mentor@lms.local / Mentor@12345")
	fmt.Println("  student: student@lms.local / Student@12345 (also priya@ and rahul@)")
}

func course(slug, title, subtitle, category string, by uuid.UUID, learn []string) repository.Course {
	c, err := q.GetCourseBySlug(ctx, slug)
	if errors.Is(err, pgx.ErrNoRows) {
		c, err = q.CreateCourse(ctx, repository.CreateCourseParams{Slug: slug, Title: title, Subtitle: subtitle, Category: category, Level: "beginner", Language: "English",
			Description: subtitle + ". Learn by watching short lessons and completing hands-on tasks that mentors review.",
			Status: "published", IsPublic: true, PriceLabel: "₹4,999", WhatYouLearn: learn, CreatedBy: &by})
	}
	must(err)
	return c
}

func video(courseID uuid.UUID, title, provider, link string, secs int32, preview bool) repository.Video {
	vs, err := q.ListCourseVideos(ctx, courseID)
	must(err)
	for _, v := range vs {
		if v.Title == title {
			return v
		}
	}
	ref, err := service.ParseVideoRef(provider, link)
	must(err)
	v, err := q.CreateVideo(ctx, repository.CreateVideoParams{CourseID: courseID, Title: title, Description: "Lesson: " + title, Provider: provider, ProviderRef: ref,
		SourceUrl: link, DurationSeconds: secs, IsPreview: preview})
	must(err)
	return v
}

func task(videoID uuid.UUID, title, instructions string, types []string, due *time.Time) repository.Task {
	v, err := q.GetVideo(ctx, videoID)
	must(err)
	ts, err := q.ListTasksByCourse(ctx, v.CourseID)
	must(err)
	for _, t := range ts {
		if t.Title == title {
			return t
		}
	}
	t, err := q.CreateTask(ctx, repository.CreateTaskParams{VideoID: videoID, Title: title, Instructions: instructions, AllowedTypes: types, MaxMarks: 10, PassMarks: 5,
		DueAt: due, AllowLate: true, MaxFiles: 5, MaxFileMb: 10})
	must(err)
	return t
}

func batch(courseID, typeID uuid.UUID, name, schedule, location string) repository.Batch {
	bs, err := q.ListBatches(ctx, repository.ListBatchesParams{CourseID: &courseID, Lim: 100})
	must(err)
	for _, b := range bs {
		if b.Name == name {
			return repository.Batch{ID: b.ID, CourseID: b.CourseID, Name: b.Name}
		}
	}
	start := time.Now().AddDate(0, 0, -7)
	end := start.AddDate(0, 3, 0)
	b, err := q.CreateBatch(ctx, repository.CreateBatchParams{CourseID: courseID, BatchTypeID: typeID, Name: name, StartDate: &start, EndDate: &end, Capacity: 40,
		Location: location, ScheduleNote: schedule, Status: "running"})
	must(err)
	return b
}

func enroll(studentID, courseID uuid.UUID, batchID *uuid.UUID, by uuid.UUID) {
	_, err := q.UpsertEnrollment(ctx, repository.UpsertEnrollmentParams{StudentID: studentID, CourseID: courseID, BatchID: batchID, AssignedBy: &by})
	must(err)
}
