-- Module 3: exam integrity events (owner: M3). Used to say "review recommended", never "cheated".
CREATE TABLE attempt_events (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    attempt_id   integer     NOT NULL REFERENCES exam_attempts (id) ON DELETE CASCADE,
    event_type   varchar(12) NOT NULL CHECK (event_type IN ('START', 'VIEW', 'SAVE', 'CHANGE', 'FLAG', 'UNFLAG', 'FOCUS_LOST', 'FOCUS_BACK', 'SUBMIT', 'AUTO_SUBMIT')),
    question_id  integer,
    client_at    timestamptz,                    -- what the browser said (display only)
    server_at    timestamptz NOT NULL DEFAULT now(),
    metadata     jsonb       CHECK (metadata IS NULL OR octet_length(metadata::text) <= 200)
);
CREATE INDEX attempt_events_attempt_idx ON attempt_events (attempt_id, server_at);
