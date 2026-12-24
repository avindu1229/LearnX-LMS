-- The months of a class (owner: M2). A lecturer adds a month first, and then puts lessons into it.
CREATE TABLE class_months (
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    package_id  integer     NOT NULL REFERENCES course_packages (id) ON DELETE CASCADE,
    period      char(7)     NOT NULL CHECK (period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),   -- 'YYYY-MM'
    title       varchar(150),   -- what the students learn, for example "Atoms and bonds"
    created_at  timestamptz NOT NULL DEFAULT now(),
    UNIQUE (package_id, period)
);

-- Every month that is used today gets its row.
INSERT INTO class_months (package_id, period)
SELECT package_id, period FROM course_topics WHERE package_id IS NOT NULL
UNION SELECT package_id, period FROM live_classes WHERE package_id IS NOT NULL
UNION SELECT package_id, period FROM month_access;

-- When a topic, a live class or a student uses a month that is not there yet, the database adds it.
CREATE FUNCTION add_missing_month() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.package_id IS NOT NULL AND NEW.period IS NOT NULL THEN
        INSERT INTO class_months (package_id, period) VALUES (NEW.package_id, NEW.period)
        ON CONFLICT (package_id, period) DO NOTHING;
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER course_topics_add_month BEFORE INSERT OR UPDATE OF package_id, period ON course_topics
    FOR EACH ROW EXECUTE FUNCTION add_missing_month();
CREATE TRIGGER live_classes_add_month BEFORE INSERT OR UPDATE OF package_id, period ON live_classes
    FOR EACH ROW EXECUTE FUNCTION add_missing_month();
CREATE TRIGGER month_access_add_month BEFORE INSERT ON month_access
    FOR EACH ROW EXECUTE FUNCTION add_missing_month();

-- So a month with topics, live classes or students cannot be deleted.
ALTER TABLE course_topics ADD CONSTRAINT course_topics_month_fk
    FOREIGN KEY (package_id, period) REFERENCES class_months (package_id, period);
ALTER TABLE live_classes ADD CONSTRAINT live_classes_month_fk
    FOREIGN KEY (package_id, period) REFERENCES class_months (package_id, period);
ALTER TABLE month_access ADD CONSTRAINT month_access_month_fk
    FOREIGN KEY (package_id, period) REFERENCES class_months (package_id, period);
