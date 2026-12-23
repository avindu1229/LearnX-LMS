-- Module 4: one row of settings for topic status bands and the exam-readiness formula (owner: M4).
-- Performance itself is computed live from M3's views (v_question_outcomes, v_exam_results) and M2's v_practice_outcomes,
-- so it can never disagree with the official marks.
CREATE TABLE analytics_settings (
    id                     smallint     PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    weak_max               integer      NOT NULL DEFAULT 49,
    needs_improvement_max  integer      NOT NULL DEFAULT 69,
    good_max               integer      NOT NULL DEFAULT 84,
    w_topic                numeric(3,2) NOT NULL DEFAULT 0.50,
    w_recent               numeric(3,2) NOT NULL DEFAULT 0.30,
    w_practice             numeric(3,2) NOT NULL DEFAULT 0.20,
    weak_penalty           numeric(4,1) NOT NULL DEFAULT 5,
    updated_by             integer      REFERENCES users (id),
    updated_at             timestamptz  NOT NULL DEFAULT now(),
    CHECK (0 < weak_max AND weak_max < needs_improvement_max AND needs_improvement_max < good_max AND good_max < 100),
    CHECK (w_topic + w_recent + w_practice = 1)
);
INSERT INTO analytics_settings DEFAULT VALUES;
