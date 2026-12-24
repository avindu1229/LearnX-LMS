-- Module 5: a student can send the payment slip to the admin on WhatsApp.

-- One row: where students pay, and the WhatsApp number of the admin. An admin fills it in on the payments page.
CREATE TABLE payment_settings (
    id               boolean      PRIMARY KEY DEFAULT true CHECK (id),   -- only the value true, so only one row
    whatsapp_number  varchar(16),                                        -- like +94771234567
    bank_name        varchar(100),
    account_name     varchar(100),
    account_number   varchar(40),
    branch           varchar(100),
    updated_at       timestamptz  NOT NULL DEFAULT now()
);
INSERT INTO payment_settings DEFAULT VALUES;

-- How the slip came to the admin. Empty while there is no slip.
ALTER TABLE payments ADD COLUMN slip_channel varchar(8) CHECK (slip_channel IN ('UPLOAD', 'WHATSAPP'));
UPDATE payments SET slip_channel = 'UPLOAD' WHERE submitted_at IS NOT NULL;

ALTER TABLE payment_history DROP CONSTRAINT payment_history_action_check;
ALTER TABLE payment_history ADD CONSTRAINT payment_history_action_check
    CHECK (action IN ('CREATED', 'SLIP_UPLOADED', 'SLIP_ON_WHATSAPP', 'APPROVED', 'REJECTED', 'CANCELLED'));
ALTER TABLE payment_history ALTER COLUMN action TYPE varchar(20);

-- A paid month covers every class of the course. When a class is added later, the students who paid get it too.
CREATE FUNCTION open_paid_months() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO month_access (student_id, package_id, period, source)
    SELECT DISTINCT r.student_id, NEW.id, r.period, 'PAYMENT' FROM course_registrations r
    WHERE r.course_id = NEW.course_id AND r.status = 'ACTIVE'
    ON CONFLICT DO NOTHING;
    RETURN NEW;
END $$;
CREATE TRIGGER course_packages_open_paid AFTER INSERT ON course_packages
    FOR EACH ROW EXECUTE FUNCTION open_paid_months();

-- A student can cancel an order before the slip is sent. Orders that were cancelled before get the same status.
ALTER TABLE payments DROP CONSTRAINT payments_status_check;
ALTER TABLE payments ADD CONSTRAINT payments_status_check
    CHECK (status IN ('AWAITING_SLIP', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'));
UPDATE payments p SET status = 'CANCELLED' WHERE p.status = 'AWAITING_SLIP'
    AND NOT EXISTS (SELECT 1 FROM course_registrations r WHERE r.payment_id = p.id AND r.status <> 'CANCELLED');
