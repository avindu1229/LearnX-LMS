-- Module 1: User & Platform Management (owner: M1)
-- Never edit a migration that has already been merged to dev. Add a new numbered file instead.

CREATE TABLE users (
    id                    integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name             varchar(100) NOT NULL,
    email                 varchar(254) NOT NULL,
    password_hash         text NOT NULL,
    role                  varchar(10)  NOT NULL CHECK (role IN ('student', 'lecturer', 'admin')),
    status                varchar(12)  NOT NULL CHECK (status IN ('PENDING', 'ACTIVE', 'SUSPENDED', 'DEACTIVATED')),
    must_change_password  boolean      NOT NULL DEFAULT false,
    failed_login_count    integer      NOT NULL DEFAULT 0,
    locked_until          timestamptz,
    created_at            timestamptz  NOT NULL DEFAULT now(),
    updated_at            timestamptz  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_key ON users (lower(email));

CREATE TABLE student_profiles (
    user_id         integer PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    student_number  varchar(30)  NOT NULL,
    institution     varchar(150)
);
CREATE UNIQUE INDEX student_profiles_number_key ON student_profiles (lower(student_number));

CREATE TABLE lecturer_profiles (
    user_id          integer PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    lecturer_number  varchar(30)  NOT NULL,
    department       varchar(150) NOT NULL,
    qualification    varchar(200),
    approval_status  varchar(10)  NOT NULL CHECK (approval_status IN ('PENDING', 'APPROVED', 'REJECTED')),
    reviewed_by      integer REFERENCES users (id),
    reviewed_at      timestamptz
);
CREATE UNIQUE INDEX lecturer_profiles_number_key ON lecturer_profiles (lower(lecturer_number));

-- One row per login. The session cookie carries only the session id; logout and
-- password changes revoke rows here, so a copied cookie stops working too.
CREATE TABLE user_sessions (
    id          uuid PRIMARY KEY,
    user_id     integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    created_at  timestamptz NOT NULL DEFAULT now(),
    expires_at  timestamptz NOT NULL,
    revoked_at  timestamptz,
    ip_address  varchar(45),
    user_agent  varchar(300)
);
CREATE INDEX user_sessions_user_idx ON user_sessions (user_id);

-- Only the SHA-256 hash of a reset token is stored, never the token itself.
CREATE TABLE password_reset_tokens (
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash  char(64) NOT NULL UNIQUE,
    expires_at  timestamptz NOT NULL,
    used_at     timestamptz,
    created_at  timestamptz NOT NULL DEFAULT now()
);

-- Account Activity / Security History. Never store passwords, tokens or API keys here.
CREATE TABLE account_activity (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id        integer REFERENCES users (id) ON DELETE SET NULL,
    activity_type  varchar(40)  NOT NULL,
    description    varchar(300),
    actor_id       integer REFERENCES users (id) ON DELETE SET NULL,
    ip_address     varchar(45),
    user_agent     varchar(300),
    created_at     timestamptz  NOT NULL DEFAULT now()
);
CREATE INDEX account_activity_user_idx ON account_activity (user_id, created_at DESC);
CREATE INDEX account_activity_type_idx ON account_activity (activity_type, created_at DESC);
