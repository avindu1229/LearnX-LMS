-- Module 5: monthly course prices and the student's cart (owner: M5). Prices are LKR.
CREATE TABLE course_pricing (
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id   integer       NOT NULL REFERENCES courses (id),
    period      char(7)       NOT NULL CHECK (period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),   -- 'YYYY-MM'
    price       numeric(10,2) NOT NULL CHECK (price >= 0),
    currency    char(3)       NOT NULL DEFAULT 'LKR' CHECK (currency = 'LKR'),
    is_active   boolean       NOT NULL DEFAULT true,
    created_at  timestamptz   NOT NULL DEFAULT now(),
    UNIQUE (course_id, period)
);
CREATE TABLE cart_items (
    id                 integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id         integer       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    course_pricing_id  integer       NOT NULL REFERENCES course_pricing (id),
    price_snapshot     numeric(10,2) NOT NULL,
    added_at           timestamptz   NOT NULL DEFAULT now(),
    UNIQUE (student_id, course_pricing_id)
);
