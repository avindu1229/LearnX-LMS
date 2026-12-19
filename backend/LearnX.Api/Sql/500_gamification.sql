-- Module 5: Gamification (XP, streaks, badges, leaderboard)

CREATE TABLE gamification_profiles (
    user_id            integer PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    xp                 integer NOT NULL DEFAULT 0 CHECK (xp >= 0),
    level              integer NOT NULL DEFAULT 1 CHECK (level >= 1),
    current_streak     integer NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
    longest_streak     integer NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
    last_activity_date date,
    updated_at         timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE xp_transactions (
    id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id       integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    amount        integer NOT NULL,
    reason        varchar(150) NOT NULL,
    source        varchar(40) NOT NULL,
    reference_key varchar(120),
    created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX xp_transactions_ref_key ON xp_transactions (user_id, reference_key) WHERE reference_key IS NOT NULL;
CREATE INDEX xp_transactions_user_idx ON xp_transactions (user_id, created_at DESC);

CREATE TABLE badges (
    code           varchar(50) PRIMARY KEY,
    name           varchar(100) NOT NULL,
    description    varchar(300) NOT NULL,
    icon           varchar(16) NOT NULL,
    xp_reward      integer NOT NULL DEFAULT 0 CHECK (xp_reward >= 0),
    criteria_type  varchar(40) NOT NULL,
    criteria_value integer NOT NULL DEFAULT 1
);

CREATE TABLE user_badges (
    user_id    integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    badge_code varchar(50) NOT NULL REFERENCES badges (code) ON DELETE CASCADE,
    earned_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, badge_code)
);

INSERT INTO badges (code, name, description, icon, xp_reward, criteria_type, criteria_value) VALUES
    ('FIRST_CHECKIN', 'First Spark',      'Complete your first daily study check-in.', '🔥', 20,  'STREAK', 1),
    ('STREAK_3',      '3-Day Streak',     'Study 3 days in a row.',                    '⚡', 50,  'STREAK', 3),
    ('STREAK_7',      'Week Warrior',     'Maintain a 7-day study streak.',            '🏆', 100, 'STREAK', 7),
    ('XP_100',        'Rising Scholar',   'Earn 100 total XP.',                        '🌟', 25,  'XP',     100),
    ('XP_500',        'Knowledge Seeker', 'Earn 500 total XP.',                        '💎', 75,  'XP',     500),
    ('XP_1000',       'LearnX Champion',  'Earn 1,000 total XP.',                      '👑', 150, 'XP',     1000)
ON CONFLICT (code) DO NOTHING;
