-- Module 5: badges and the ones each student earned (owner: M5).
CREATE TABLE badges (
    id              integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code            varchar(30)  NOT NULL UNIQUE,
    name            varchar(60)  NOT NULL,
    description     varchar(200) NOT NULL,
    icon            varchar(30)  NOT NULL,     -- lucide icon name
    criteria_type   varchar(30)  NOT NULL,
    criteria_value  integer      NOT NULL
);
CREATE TABLE student_badges (
    student_id  integer     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    badge_id    integer     NOT NULL REFERENCES badges (id),
    earned_at   timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (student_id, badge_id)
);
INSERT INTO badges (code, name, description, icon, criteria_type, criteria_value) VALUES
    ('FIRST_STEP',        'First Step',        'Complete your first learning activity.',         'footprints',  'ACTIVITY_COUNT',      1),
    ('SEVEN_DAY_LEARNER', 'Seven-Day Learner', 'Learn 7 days in a row.',                         'flame',       'STREAK_DAYS',         7),
    ('QUIZ_MASTER',       'Quiz Master',       'Score 80% or more in 3 released results.',       'trophy',      'RESULTS_AT_LEAST_80', 3),
    ('COURSE_EXPLORER',   'Course Explorer',   'Be active in 2 courses.',                        'compass',     'ACTIVE_COURSES',      2),
    ('IMPROVING_STUDENT', 'Improving Student', 'Improve a course result by 10 points or more.', 'trending-up', 'RESULT_IMPROVED_BY',  10),
    ('FLASHCARD_FAN',     'Flashcard Fan',     'Review flashcards on 10 different days.',        'layers',      'FLASHCARD_DAYS',      10);
