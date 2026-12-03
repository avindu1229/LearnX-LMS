CREATE TABLE IF NOT EXISTS users (
    id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name     varchar(100) NOT NULL,
    email         varchar(254) NOT NULL,
    password_hash text         NOT NULL,
    role          varchar(10)  NOT NULL CHECK (role IN ('student', 'teacher', 'admin')),
    created_at    timestamptz  NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_key ON users (lower(email));
