-- How a student got into a course (owner: M2): ADMIN added, PAYMENT approved (M5), or SEED demo data.
ALTER TABLE enrollments
    ADD COLUMN source varchar(10) NOT NULL DEFAULT 'ADMIN' CHECK (source IN ('ADMIN', 'PAYMENT', 'SEED'));
UPDATE enrollments SET source = 'SEED';   -- rows that exist now came from the demo seeder
