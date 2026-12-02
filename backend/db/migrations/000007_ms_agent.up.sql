-- MS Agent CRM link: the CRM pushes paying students here; an admin approves them into real students.
-- Courses marked ms_agent_listed (with their fee) are the ones the CRM can sell.
ALTER TABLE courses ADD COLUMN ms_agent_listed boolean NOT NULL DEFAULT false;

CREATE TABLE ms_agent_students (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    crm_lead_id   bigint NOT NULL UNIQUE,
    crm_order_id  bigint,
    order_code    text NOT NULL DEFAULT '',
    name          text NOT NULL,
    email         text NOT NULL DEFAULT '',
    phone         text NOT NULL DEFAULT '',
    age           int,
    gender        text NOT NULL DEFAULT '',
    country       text NOT NULL DEFAULT '',
    staff_name    text NOT NULL DEFAULT '',
    course_ids    uuid[] NOT NULL DEFAULT '{}',
    total_paise   bigint NOT NULL DEFAULT 0,
    paid_paise    bigint NOT NULL DEFAULT 0,   -- verified in the CRM
    pending_paise bigint NOT NULL DEFAULT 0,   -- recorded in the CRM, not yet verified
    due_on        date,                        -- next payment date: the account locks after this day while money is due
    status        text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    student_id    uuid REFERENCES users (id) ON DELETE SET NULL,
    temp_password text NOT NULL DEFAULT '',
    locked        boolean NOT NULL DEFAULT false,
    locked_at     timestamptz,
    note          text NOT NULL DEFAULT '',
    push_count    int NOT NULL DEFAULT 1,
    last_push_at  timestamptz NOT NULL DEFAULT now(),
    reviewed_by   uuid REFERENCES users (id) ON DELETE SET NULL,
    reviewed_at   timestamptz,
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ms_agent_students_status_idx ON ms_agent_students (status, last_push_at DESC);
CREATE INDEX ms_agent_students_student_idx ON ms_agent_students (student_id);
