-- Core schema: roles, role profiles, teacher approvals, courses, enrolments.
-- Upgrades the 001 `users` table in place (keeps existing accounts).

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Roles ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles (
    id   smallint    PRIMARY KEY,
    name varchar(10) NOT NULL UNIQUE
);
INSERT INTO roles (id, name) VALUES (1, 'student'), (2, 'teacher'), (3, 'admin')
ON CONFLICT DO NOTHING;

-- Users: swap the text role for a foreign key, add status and updated_at.
ALTER TABLE users ADD COLUMN IF NOT EXISTS role_id    smallint REFERENCES roles (id);
ALTER TABLE users ADD COLUMN IF NOT EXISTS status     varchar(10) NOT NULL DEFAULT 'active';
ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
UPDATE users u SET role_id = r.id FROM roles r WHERE r.name = u.role AND u.role_id IS NULL;
ALTER TABLE users ALTER COLUMN role_id SET NOT NULL;
ALTER TABLE users DROP COLUMN role;
ALTER TABLE users ADD CONSTRAINT users_status_check CHECK (status IN ('active', 'pending', 'rejected'));
ALTER TABLE users ADD CONSTRAINT users_id_role_key UNIQUE (id, role_id);
CREATE TRIGGER users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Role profiles. The (user_id, role_id) foreign key guarantees a profile row
-- can only belong to a user that really has that role.
CREATE TABLE students (
    user_id    integer     PRIMARY KEY,
    role_id    smallint    NOT NULL DEFAULT 1 CHECK (role_id = 1),
    phone      varchar(30),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (user_id, role_id) REFERENCES users (id, role_id) ON DELETE CASCADE
);

CREATE TABLE teachers (
    user_id       integer     PRIMARY KEY,
    role_id       smallint    NOT NULL DEFAULT 2 CHECK (role_id = 2),
    subject       varchar(100),
    qualification varchar(200),
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (user_id, role_id) REFERENCES users (id, role_id) ON DELETE CASCADE
);

CREATE TABLE admins (
    user_id    integer     PRIMARY KEY,
    role_id    smallint    NOT NULL DEFAULT 3 CHECK (role_id = 3),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (user_id, role_id) REFERENCES users (id, role_id) ON DELETE CASCADE
);

-- Profile rows for accounts created before this migration.
INSERT INTO students (user_id) SELECT id FROM users WHERE role_id = 1;
INSERT INTO teachers (user_id) SELECT id FROM users WHERE role_id = 2;
INSERT INTO admins   (user_id) SELECT id FROM users WHERE role_id = 3;

-- Teacher approval requests ----------------------------------------
CREATE TABLE teacher_approval_requests (
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    teacher_id  integer     NOT NULL REFERENCES teachers (user_id) ON DELETE CASCADE,
    status      varchar(10) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    reviewed_by integer     REFERENCES admins (user_id),
    review_note varchar(500),
    reviewed_at timestamptz,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now(),
    CHECK ((status = 'pending' AND reviewed_by IS NULL AND reviewed_at IS NULL)
        OR (status <> 'pending' AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL))
);
CREATE UNIQUE INDEX one_pending_request_per_teacher ON teacher_approval_requests (teacher_id) WHERE status = 'pending';
CREATE INDEX approval_requests_status_idx ON teacher_approval_requests (status);

-- Courses (basic) ---------------------------------------------------
CREATE TABLE courses (
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    teacher_id  integer       NOT NULL REFERENCES teachers (user_id),
    title       varchar(150)  NOT NULL,
    subject     varchar(100)  NOT NULL,
    level       varchar(50)   NOT NULL DEFAULT 'Foundation',
    description text          NOT NULL DEFAULT '',
    price       numeric(10,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
    status      varchar(10)   NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    created_at  timestamptz   NOT NULL DEFAULT now(),
    updated_at  timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX courses_teacher_idx ON courses (teacher_id);

-- Course enrolments (basic) -----------------------------------------
CREATE TABLE course_enrolments (
    id                 integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id          integer       NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    student_id         integer       NOT NULL REFERENCES students (user_id) ON DELETE CASCADE,
    status             varchar(10)   NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    price_at_enrolment numeric(10,2) NOT NULL CHECK (price_at_enrolment >= 0),
    created_at         timestamptz   NOT NULL DEFAULT now(),
    updated_at         timestamptz   NOT NULL DEFAULT now(),
    UNIQUE (course_id, student_id)
);
CREATE INDEX enrolments_student_idx ON course_enrolments (student_id);

-- Keep updated_at current on every table that has it.
CREATE TRIGGER students_updated_at   BEFORE UPDATE ON students                  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER teachers_updated_at   BEFORE UPDATE ON teachers                  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER admins_updated_at     BEFORE UPDATE ON admins                    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER approvals_updated_at  BEFORE UPDATE ON teacher_approval_requests FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER courses_updated_at    BEFORE UPDATE ON courses                   FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER enrolments_updated_at BEFORE UPDATE ON course_enrolments         FOR EACH ROW EXECUTE FUNCTION set_updated_at();
