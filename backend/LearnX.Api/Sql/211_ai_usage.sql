-- AI usage log (owner: M2): one row per AI call. The prompt text is NEVER stored (privacy).
-- AiService counts today's rows for the daily limit. ai_summaries caches generated summaries.
CREATE TABLE ai_usage (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id        integer     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    feature        varchar(20) NOT NULL,
    model          varchar(80),
    success        boolean     NOT NULL,
    used_fallback  boolean     NOT NULL DEFAULT false,
    input_tokens   integer,
    output_tokens  integer,
    created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_usage_user_day_idx ON ai_usage (user_id, created_at);
CREATE TABLE ai_summaries (
    id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    material_id  integer     REFERENCES course_materials (id) ON DELETE CASCADE,
    topic_id     integer     REFERENCES course_topics (id) ON DELETE CASCADE,
    length       varchar(8)  NOT NULL CHECK (length IN ('SHORT', 'MEDIUM', 'DETAILED')),
    language     varchar(2)  NOT NULL CHECK (language IN ('EN', 'SI', 'BI')),
    summary      text        NOT NULL,
    sources      jsonb       NOT NULL DEFAULT '[]',
    created_at   timestamptz NOT NULL DEFAULT now(),
    CHECK ((material_id IS NULL) <> (topic_id IS NULL))
);
CREATE UNIQUE INDEX ai_summaries_material_key ON ai_summaries (material_id, length, language) WHERE material_id IS NOT NULL;
CREATE UNIQUE INDEX ai_summaries_topic_key    ON ai_summaries (topic_id, length, language)    WHERE topic_id IS NOT NULL;
