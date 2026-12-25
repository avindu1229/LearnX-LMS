-- DEMO DATA ONLY (runs when SEED_DEMO_DATA=true). Owner: M4.
-- Question bank scores and two finished challenges for the demo student, so "My performance" shows every kind of mark.

-- 1. Four question bank scores of the last days.
INSERT INTO question_bank_results (student_id, topic_id, score, total, done_at)
SELECT u.id, t.id, x.score, 5, now() - x.days * interval '1 day'
FROM (VALUES ('Electricity', 2, 8), ('Matter', 3, 6), ('Forces and motion', 4, 3), ('Electricity', 3, 1)) AS x(topic, score, days)
JOIN users u ON u.email = 'student@learnx.local'
JOIN courses c ON c.course_code = 'SCI-101'
JOIN course_topics t ON t.course_id = c.id AND t.name = x.topic;

-- 2. Two challenges are done. The Electricity challenges stay open, because that is the weak topic.
INSERT INTO challenge_results (challenge_id, student_id, score, total, done_at)
SELECT ch.id, u.id, x.score, 5, ch.created_at + interval '2 hours'
FROM (VALUES ('kasun.demo@learnx.local', 'The human body', 4), ('hiruni.demo@learnx.local', 'Matter', 3)) AS x(sender, topic, score)
JOIN users s ON s.email = x.sender
JOIN topic_challenges ch ON ch.created_by = s.id
JOIN course_topics t ON t.id = ch.topic_id AND t.name = x.topic
JOIN users u ON u.email = 'student@learnx.local'
ON CONFLICT DO NOTHING;
