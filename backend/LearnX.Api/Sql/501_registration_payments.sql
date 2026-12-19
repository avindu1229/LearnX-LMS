-- Module 5: Course registration & manual payment verification

CREATE TABLE payment_submissions (
    id                  bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id          integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    total_amount_lkr    numeric(10, 2) NOT NULL CHECK (total_amount_lkr >= 0),
    payment_reference   varchar(120),
    slip_file_name      varchar(255) NOT NULL,
    slip_storage_key    varchar(255) NOT NULL,
    slip_content_type   varchar(100) NOT NULL,
    slip_size_bytes     bigint NOT NULL CHECK (slip_size_bytes > 0),
    status              varchar(16) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    verification_notes  varchar(500),
    rejection_reason    varchar(500),
    reviewed_by         integer REFERENCES users (id),
    reviewed_at         timestamptz,
    resubmitted_from_id bigint REFERENCES payment_submissions (id),
    created_at          timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payment_submissions_student_idx ON payment_submissions (student_id, created_at DESC);
CREATE INDEX payment_submissions_status_idx ON payment_submissions (status, created_at DESC);

CREATE TABLE payment_submission_items (
    payment_id    bigint NOT NULL REFERENCES payment_submissions (id) ON DELETE CASCADE,
    enrollment_id integer NOT NULL REFERENCES enrollments (id) ON DELETE CASCADE,
    course_id     integer NOT NULL REFERENCES courses (id),
    amount_lkr    numeric(10, 2) NOT NULL CHECK (amount_lkr >= 0),
    PRIMARY KEY (payment_id, enrollment_id)
);
CREATE INDEX payment_items_enrollment_idx ON payment_submission_items (enrollment_id);
CREATE INDEX payment_items_course_idx ON payment_submission_items (course_id);
