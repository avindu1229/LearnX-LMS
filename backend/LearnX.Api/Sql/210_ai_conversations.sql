-- AI tutor chats (owner: M2). mode TUTOR = general tutor; COURSE = "Ask My Course" (needs a course).
-- sources = which material sections an answer was based on.
CREATE TABLE ai_conversations (
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     integer      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    course_id   integer      REFERENCES courses (id),
    mode        varchar(6)   NOT NULL CHECK (mode IN ('TUTOR', 'COURSE')),
    language    varchar(2)   NOT NULL CHECK (language IN ('EN', 'SI', 'BI')),
    title       varchar(100) NOT NULL,
    created_at  timestamptz  NOT NULL DEFAULT now(),
    updated_at  timestamptz  NOT NULL DEFAULT now(),
    CHECK (mode = 'TUTOR' OR course_id IS NOT NULL)
);
CREATE INDEX ai_conversations_user_idx ON ai_conversations (user_id, updated_at DESC);
CREATE TABLE ai_messages (
    id               integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    conversation_id  integer     NOT NULL REFERENCES ai_conversations (id) ON DELETE CASCADE,
    role             varchar(9)  NOT NULL CHECK (role IN ('USER', 'ASSISTANT')),
    content          text        NOT NULL,
    sources          jsonb       NOT NULL DEFAULT '[]',
    created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_messages_conversation_idx ON ai_messages (conversation_id, id);
