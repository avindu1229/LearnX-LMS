-- Shared file records (owner: team lead). Every upload in every module (materials, past papers,
-- submissions, payment slips) gets one row here; the module's own table stores the file id.
-- The file itself is on disk under FILE_STORAGE_PATH with a random name (storage_key), never the real name.
CREATE TABLE stored_files (
    id             integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    category       varchar(12)  NOT NULL CHECK (category IN ('MATERIAL', 'PAST_PAPER', 'SUBMISSION', 'PAYMENT_SLIP')),
    original_name  varchar(255) NOT NULL,
    storage_key    varchar(64)  NOT NULL UNIQUE,      -- random GUID file name on disk
    content_type   varchar(100) NOT NULL,
    size_bytes     bigint       NOT NULL CHECK (size_bytes > 0),
    sha256         char(64)     NOT NULL,
    uploaded_by    integer      NOT NULL REFERENCES users (id),
    uploaded_at    timestamptz  NOT NULL DEFAULT now()
);
