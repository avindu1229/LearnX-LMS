-- Module 1: LearnX now creates the lecturer ID: LEC-0001, LEC-0002 and so on.
-- next_lecturer_number() skips a number that is already taken.
CREATE SEQUENCE lecturer_number_seq;

CREATE FUNCTION next_lecturer_number() RETURNS varchar
LANGUAGE plpgsql AS $$
DECLARE
    n bigint;
    candidate varchar;
BEGIN
    LOOP
        n := nextval('lecturer_number_seq');
        candidate := 'LEC-' || lpad(n::text, greatest(4, length(n::text)), '0');
        EXIT WHEN NOT EXISTS (SELECT 1 FROM lecturer_profiles WHERE lower(lecturer_number) = lower(candidate));
    END LOOP;
    RETURN candidate;
END
$$;
