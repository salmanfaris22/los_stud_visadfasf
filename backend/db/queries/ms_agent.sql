-- name: MsAgentCourses :many
SELECT id, slug, title, status, fee_paise, price_label, thumbnail_url FROM courses
WHERE ms_agent_listed AND status <> 'archived'
ORDER BY title;

-- name: SetCourseMsAgent :execrows
UPDATE courses SET ms_agent_listed = @listed, updated_at = now() WHERE id = @id;

-- name: CourseTitles :many
SELECT id, title FROM courses WHERE id = ANY(@ids::uuid[]);

-- name: GetMsAgentByLead :one
SELECT * FROM ms_agent_students WHERE crm_lead_id = $1;

-- name: GetMsAgent :one
SELECT * FROM ms_agent_students WHERE id = $1;

-- name: MsAgentByLeads :many
SELECT sqlc.embed(m), u.student_code, u.status AS user_status
FROM ms_agent_students m LEFT JOIN users u ON u.id = m.student_id
WHERE m.crm_lead_id = ANY(@leads::bigint[]);

-- name: ListMsAgent :many
SELECT sqlc.embed(m), u.student_code, u.status AS user_status, count(*) OVER () AS total_count
FROM ms_agent_students m LEFT JOIN users u ON u.id = m.student_id
WHERE (sqlc.narg('status')::text IS NULL OR m.status = sqlc.narg('status'))
  AND (sqlc.narg('q')::text IS NULL OR m.name ILIKE '%' || sqlc.narg('q') || '%' OR m.email ILIKE '%' || sqlc.narg('q') || '%'
       OR m.phone ILIKE '%' || sqlc.narg('q') || '%' OR m.order_code ILIKE '%' || sqlc.narg('q') || '%')
ORDER BY m.last_push_at DESC
LIMIT @lim::int OFFSET @off::int;

-- name: MsAgentCounts :one
SELECT count(*) FILTER (WHERE status = 'pending')::int AS pending,
       count(*) FILTER (WHERE status = 'approved')::int AS approved,
       count(*) FILTER (WHERE locked)::int AS locked
FROM ms_agent_students;

-- name: InsertMsAgent :one
INSERT INTO ms_agent_students (crm_lead_id, crm_order_id, order_code, name, email, phone, age, gender, country, staff_name,
                               course_ids, total_paise, paid_paise, pending_paise, due_on)
VALUES (@crm_lead_id, sqlc.narg('crm_order_id'), @order_code, @name, @email, @phone, sqlc.narg('age'), @gender, @country, @staff_name,
        @course_ids, @total_paise, @paid_paise, @pending_paise, sqlc.narg('due_on'))
RETURNING *;

-- name: UpdateMsAgentPush :one
UPDATE ms_agent_students
SET crm_order_id = sqlc.narg('crm_order_id'), order_code = @order_code, name = @name, email = @email, phone = @phone,
    age = sqlc.narg('age'), gender = @gender, country = @country, staff_name = @staff_name, course_ids = @course_ids,
    total_paise = @total_paise, paid_paise = @paid_paise, pending_paise = @pending_paise, due_on = sqlc.narg('due_on'),
    status = CASE WHEN status = 'rejected' THEN 'pending' ELSE status END,
    push_count = push_count + 1, last_push_at = now(), updated_at = now()
WHERE id = @id
RETURNING *;

-- name: ApproveMsAgent :one
UPDATE ms_agent_students
SET status = 'approved', student_id = @student_id, temp_password = @temp_password, course_ids = @course_ids,
    name = @name, email = @email, phone = @phone,
    reviewed_by = sqlc.narg('reviewed_by'), reviewed_at = now(), updated_at = now()
WHERE id = @id AND status = 'pending'
RETURNING *;

-- name: RejectMsAgent :one
UPDATE ms_agent_students
SET status = 'rejected', note = @note, reviewed_by = sqlc.narg('reviewed_by'), reviewed_at = now(), updated_at = now()
WHERE id = @id AND status = 'pending'
RETURNING *;

-- name: SetMsAgentLocked :exec
UPDATE ms_agent_students
SET locked = @locked, locked_at = CASE WHEN @locked::boolean THEN now() ELSE NULL END, updated_at = now()
WHERE id = @id;

-- name: MsAgentToLock :many
-- Approved students with money still due whose due day has fully passed (India time).
SELECT * FROM ms_agent_students
WHERE status = 'approved' AND NOT locked AND student_id IS NOT NULL
  AND total_paise > paid_paise + pending_paise
  AND due_on IS NOT NULL AND due_on < (now() AT TIME ZONE 'Asia/Kolkata')::date;

-- name: SetMsAgentUserStatus :exec
UPDATE users SET status = @status, updated_at = now() WHERE id = @id;
