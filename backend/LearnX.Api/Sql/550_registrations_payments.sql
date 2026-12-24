-- Module 5: checkout creates one payment (unique REG-YYYY-NNNNN reference) and one registration per course.
-- Only an admin approving the payment makes a registration ACTIVE (and enrols the student through M2's IEnrollmentService).
CREATE SEQUENCE payment_reference_seq;
CREATE TABLE payments (
    id                integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id        integer       NOT NULL REFERENCES users (id),
    reference         varchar(20)   NOT NULL UNIQUE,
    amount            numeric(10,2) NOT NULL CHECK (amount >= 0),
    currency          char(3)       NOT NULL DEFAULT 'LKR',
    status            varchar(13)   NOT NULL DEFAULT 'AWAITING_SLIP' CHECK (status IN ('AWAITING_SLIP', 'PENDING', 'APPROVED', 'REJECTED')),
    payment_method    varchar(15)   CHECK (payment_method IN ('BANK_TRANSFER', 'ONLINE_TRANSFER', 'CASH_DEPOSIT')),
    payment_date      date,
    note              varchar(300),
    submitted_at      timestamptz,
    verified_at       timestamptz,
    verified_by       integer       REFERENCES users (id),
    rejection_reason  varchar(500),
    created_at        timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX payments_status_idx ON payments (status, submitted_at);
CREATE INDEX payments_student_idx ON payments (student_id, created_at DESC);

CREATE TABLE course_registrations (
    id                 integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id         integer       NOT NULL REFERENCES users (id),
    course_id          integer       NOT NULL REFERENCES courses (id),
    course_pricing_id  integer       NOT NULL REFERENCES course_pricing (id),
    period             char(7)       NOT NULL,
    price              numeric(10,2) NOT NULL,
    payment_id         integer       NOT NULL REFERENCES payments (id),
    status             varchar(17)   NOT NULL DEFAULT 'PENDING_PAYMENT' CHECK (status IN ('PENDING_PAYMENT', 'PAYMENT_SUBMITTED', 'ACTIVE', 'REJECTED', 'CANCELLED')),
    created_at         timestamptz   NOT NULL DEFAULT now(),
    updated_at         timestamptz   NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX course_registrations_one_live ON course_registrations (student_id, course_id, period) WHERE status NOT IN ('CANCELLED', 'REJECTED');
CREATE INDEX course_registrations_payment_idx ON course_registrations (payment_id);

CREATE TABLE payment_slips (
    id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    payment_id   integer     NOT NULL REFERENCES payments (id),
    file_id      integer     NOT NULL REFERENCES stored_files (id),
    uploaded_at  timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE payment_history (
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    payment_id  integer      NOT NULL REFERENCES payments (id),
    action      varchar(15)  NOT NULL CHECK (action IN ('CREATED', 'SLIP_UPLOADED', 'APPROVED', 'REJECTED', 'CANCELLED')),
    by_user     integer      NOT NULL REFERENCES users (id),
    reason      varchar(500),
    at          timestamptz  NOT NULL DEFAULT now()
);
