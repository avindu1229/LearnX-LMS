-- Module 5: notification categories, references and preferences (owner: M5). Old rows become SYSTEM.
ALTER TABLE notifications
    ADD COLUMN category       varchar(20) NOT NULL DEFAULT 'SYSTEM'
        CHECK (category IN ('EXAM', 'RESULT', 'COURSE', 'MATERIAL', 'RECOMMENDATION', 'ACHIEVEMENT', 'ANNOUNCEMENT', 'SYSTEM', 'SECURITY', 'PAYMENT')),
    ADD COLUMN reference_type varchar(20),
    ADD COLUMN reference_id   integer;

-- No row = defaults (in-app on for every category). SECURITY is always on (locked in the API).
CREATE TABLE notification_preferences (
    user_id         integer     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    category        varchar(20) NOT NULL CHECK (category IN ('EXAM', 'RESULT', 'COURSE', 'MATERIAL', 'RECOMMENDATION', 'ACHIEVEMENT', 'ANNOUNCEMENT', 'SYSTEM', 'SECURITY', 'PAYMENT')),
    in_app_enabled  boolean     NOT NULL DEFAULT true,
    email_enabled   boolean     NOT NULL DEFAULT false,
    PRIMARY KEY (user_id, category)
);
