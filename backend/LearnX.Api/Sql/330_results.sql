-- Module 3: results (owner: M3). Students only see RELEASED results.
CREATE TABLE results (
    id                   integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    attempt_id           integer      NOT NULL UNIQUE REFERENCES exam_attempts (id),
    score                numeric(7,2) NOT NULL DEFAULT 0,
    total_marks          numeric(7,2) NOT NULL,
    percentage           numeric(5,2) NOT NULL DEFAULT 0,
    objective_correct    integer      NOT NULL DEFAULT 0,
    objective_incorrect  integer      NOT NULL DEFAULT 0,
    status               varchar(8)   NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'VERIFIED', 'RELEASED')),
    overall_feedback     text,
    verified_by          integer      REFERENCES users (id),
    verified_at          timestamptz,
    released_by          integer      REFERENCES users (id),
    released_at          timestamptz,
    updated_at           timestamptz  NOT NULL DEFAULT now(),
    CHECK (status <> 'RELEASED' OR released_at IS NOT NULL)
);
