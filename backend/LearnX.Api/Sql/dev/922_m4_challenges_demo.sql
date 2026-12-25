-- DEMO DATA ONLY (runs when SEED_DEMO_DATA=true). Owner: M4.
-- For SCI-101: 25 question bank questions that are in no exam, one recording for each topic,
-- and challenges from classmates. The recording links open a YouTube search, so they always work.
CREATE TEMP TABLE bank_demo AS SELECT * FROM (VALUES
    ('Photosynthesis', 1, 'EASY', 'TRUE_FALSE', 'Chlorophyll is the green pigment in leaves.', 'TRUE', NULL, NULL, NULL),
    ('Photosynthesis', 2, 'EASY', 'MCQ', 'In which part of the plant cell does photosynthesis happen?', 'Chloroplast', 'Nucleus', 'Cell wall', 'Vacuole'),
    ('Photosynthesis', 3, 'MEDIUM', 'MCQ', 'Through which openings does carbon dioxide enter a leaf?', 'Stomata', 'Root hairs', 'Xylem', 'Petals'),
    ('Photosynthesis', 4, 'MEDIUM', 'FILL_BLANK', 'The sugar that plants make in photosynthesis is called ____.', 'glucose', NULL, NULL, NULL),
    ('Photosynthesis', 5, 'HARD', 'MCQ', 'Which test shows that a leaf made starch?', 'Iodine turns blue-black', 'Limewater turns milky', 'Litmus turns red', 'A glowing splint relights'),
    ('Electricity', 1, 'EASY', 'TRUE_FALSE', 'Voltage is measured in volts.', 'TRUE', NULL, NULL, NULL),
    ('Electricity', 2, 'EASY', 'MCQ', 'Which device measures electric current?', 'Ammeter', 'Voltmeter', 'Thermometer', 'Barometer'),
    ('Electricity', 3, 'MEDIUM', 'MCQ', 'A 5 ohm resistor carries 2 A. What is the voltage across it?', '10 V', '2.5 V', '7 V', '3 V'),
    ('Electricity', 4, 'MEDIUM', 'FILL_BLANK', 'The unit of electrical resistance is the ____.', 'ohm', NULL, NULL, NULL),
    ('Electricity', 5, 'HARD', 'MCQ', 'Two 3 ohm resistors are in series. What is the total resistance?', '6 ohms', '1.5 ohms', '3 ohms', '9 ohms'),
    ('Matter', 1, 'EASY', 'TRUE_FALSE', 'A liquid takes the shape of its container.', 'TRUE', NULL, NULL, NULL),
    ('Matter', 2, 'EASY', 'MCQ', 'In which state are the particles closest together?', 'Solid', 'Liquid', 'Gas', 'Steam'),
    ('Matter', 3, 'MEDIUM', 'MCQ', 'What is the change from a solid straight to a gas called?', 'Sublimation', 'Melting', 'Boiling', 'Condensation'),
    ('Matter', 4, 'MEDIUM', 'FILL_BLANK', 'The change from a liquid to a solid is called ____.', 'freezing', NULL, NULL, NULL),
    ('Matter', 5, 'HARD', 'MCQ', 'A block has a mass of 20 g and a volume of 10 cm3. What is its density?', '2 g/cm3', '200 g/cm3', '0.5 g/cm3', '30 g/cm3'),
    ('Forces and motion', 1, 'EASY', 'TRUE_FALSE', 'Friction acts against the motion of an object.', 'TRUE', NULL, NULL, NULL),
    ('Forces and motion', 2, 'EASY', 'MCQ', 'Which force pulls objects towards the Earth?', 'Gravity', 'Friction', 'Magnetism', 'Air resistance'),
    ('Forces and motion', 3, 'MEDIUM', 'MCQ', 'A car travels 100 m in 5 s. What is its average speed?', '20 m/s', '500 m/s', '95 m/s', '0.05 m/s'),
    ('Forces and motion', 4, 'MEDIUM', 'FILL_BLANK', 'Force is equal to mass times ____.', 'acceleration', NULL, NULL, NULL),
    ('Forces and motion', 5, 'HARD', 'MCQ', 'A 5 kg box is pushed with 20 N and friction is 5 N. What is its acceleration?', '3 m/s2', '4 m/s2', '5 m/s2', '15 m/s2'),
    ('The human body', 1, 'EASY', 'TRUE_FALSE', 'Red blood cells carry oxygen.', 'TRUE', NULL, NULL, NULL),
    ('The human body', 2, 'EASY', 'MCQ', 'Which system breaks down food?', 'Digestive system', 'Nervous system', 'Skeletal system', 'Respiratory system'),
    ('The human body', 3, 'MEDIUM', 'MCQ', 'Where are most nutrients absorbed into the blood?', 'Small intestine', 'Stomach', 'Mouth', 'Large intestine'),
    ('The human body', 4, 'MEDIUM', 'FILL_BLANK', 'The human heart has ____ chambers.', 'four', NULL, NULL, NULL),
    ('The human body', 5, 'HARD', 'MCQ', 'Which chamber of the heart pumps blood to the whole body?', 'Left ventricle', 'Right ventricle', 'Left atrium', 'Right atrium')
) AS v(topic, n, level, kind, text, answer, w1, w2, w3);

-- 1. The questions and their options.
WITH added AS (
    INSERT INTO questions (course_id, topic_id, question_type, difficulty, marks, language, question_text, correct_answer,
                           accepted_answers, explanation, status, source, created_by)
    SELECT c.id, t.id, b.kind, b.level, 1, 'EN', b.text, CASE WHEN b.kind = 'TRUE_FALSE' THEN b.answer END,
           CASE WHEN b.answer = 'four' THEN '["four", "4"]'::jsonb WHEN b.answer = 'ohm' THEN '["ohm", "ohms"]'::jsonb
                WHEN b.kind = 'FILL_BLANK' THEN jsonb_build_array(b.answer) END,
           CASE WHEN b.kind <> 'TRUE_FALSE' THEN 'The correct answer is: ' || b.answer || '.' ELSE 'This sentence is true.' END,
           'APPROVED', 'MANUAL', c.lecturer_id
    FROM bank_demo b JOIN courses c ON c.course_code = 'SCI-101' JOIN course_topics t ON t.course_id = c.id AND t.name = b.topic
    WHERE c.lecturer_id IS NOT NULL
    RETURNING id, question_text)
INSERT INTO question_options (question_id, option_text, is_correct, order_no)
SELECT a.id, o.text, o.n = 1, o.n
FROM added a JOIN bank_demo b ON b.text = a.question_text AND b.kind = 'MCQ'
CROSS JOIN LATERAL (VALUES (b.answer, 1), (b.w1, 2), (b.w2, 3), (b.w3, 4)) AS o(text, n);

-- 2. One recording for each topic.
INSERT INTO course_materials (course_id, topic_id, title, description, kind, url, language, status, text_status, uploaded_by, published_at)
SELECT c.id, t.id, 'Recording: ' || t.name, 'Watch this first, then answer the questions.', 'VIDEO',
       'https://www.youtube.com/results?search_query=grade+10+science+' || replace(lower(t.name), ' ', '+'),
       'EN', 'PUBLISHED', 'NO_TEXT', c.lecturer_id, now()
FROM courses c JOIN course_topics t ON t.course_id = c.id AND t.name IN (SELECT topic FROM bank_demo)
WHERE c.course_code = 'SCI-101' AND c.lecturer_id IS NOT NULL;

-- 3. Challenges from classmates: the five questions above. Two are about Electricity, the weak topic of the demo student.
WITH sent AS (
    INSERT INTO topic_challenges (course_id, topic_id, created_by, created_at)
    SELECT c.id, t.id, u.id, now() - x.hours * interval '1 hour'
    FROM (VALUES ('sachini.demo@learnx.local', 'Electricity', 5), ('nimali.demo@learnx.local', 'Electricity', 28),
                 ('hiruni.demo@learnx.local', 'Matter', 9), ('fathima.demo@learnx.local', 'Forces and motion', 30),
                 ('kasun.demo@learnx.local', 'The human body', 52)) AS x(email, topic, hours)
    JOIN users u ON u.email = x.email JOIN courses c ON c.course_code = 'SCI-101'
    JOIN course_topics t ON t.course_id = c.id AND t.name = x.topic
    RETURNING id, topic_id, created_by),
asked AS (
    INSERT INTO challenge_questions (challenge_id, question_id, order_no)
    SELECT s.id, q.id, b.n FROM sent s JOIN questions q ON q.topic_id = s.topic_id JOIN bank_demo b ON b.text = q.question_text)
INSERT INTO challenge_results (challenge_id, student_id, score, total)
SELECT s.id, u.id, 2 + (u.id + s.id) % 4, 5
FROM sent s JOIN users u ON u.email LIKE '%.demo@learnx.local' AND u.id <> s.created_by AND (u.id + s.id) % 3 <> 0;

DROP TABLE bank_demo;
