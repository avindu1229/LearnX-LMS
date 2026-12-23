-- Student numbers are now created by the system, not typed by the student (owner: M1).
-- Format: 001A, 002A … 999A, then 001B … 999B, and so on up to 999Z.
-- next_student_number() skips any number that is already taken (for example one typed in before this change).

CREATE SEQUENCE IF NOT EXISTS student_number_seq;

CREATE OR REPLACE FUNCTION next_student_number() RETURNS varchar
LANGUAGE plpgsql AS $$
DECLARE
    n bigint;
    candidate varchar;
BEGIN
    LOOP
        n := nextval('student_number_seq');
        IF n > 999 * 26 THEN
            RAISE EXCEPTION 'All student numbers up to 999Z are used';
        END IF;
        candidate := lpad((((n - 1) % 999) + 1)::text, 3, '0') || chr(65 + ((n - 1) / 999)::int);
        EXIT WHEN NOT EXISTS (SELECT 1 FROM student_profiles WHERE lower(student_number) = lower(candidate));
    END LOOP;
    RETURN candidate;
END
$$;
