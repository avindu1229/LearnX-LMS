-- DEMO DATA ONLY (runs when SEED_DEMO_DATA=true). Owner: M2.
-- Four flashcard sets from the demo lecturer, so the flashcards page is not empty.
-- Does nothing if the demo courses do not exist. One set is a draft that the lecturer can check and publish.

WITH sets (code, topic, title, source, status) AS (VALUES
    ('SCI-101', 'Photosynthesis', 'Photosynthesis key words', 'MANUAL', 'PUBLISHED'),
    ('SCI-101', 'Electricity', 'Electricity: units and symbols', 'MANUAL', 'PUBLISHED'),
    ('SCI-101', 'Forces and motion', 'Newton''s laws', 'MANUAL', 'DRAFT'),
    ('ICT-101', 'Inside a computer', 'Parts of a computer', 'MANUAL', 'PUBLISHED')
),
cards (title, n, front, back) AS (VALUES
    ('Photosynthesis key words', 1, 'What do plants make in photosynthesis?', 'Glucose (their food) and oxygen.'),
    ('Photosynthesis key words', 2, 'What is chlorophyll?', 'The green substance in leaves that catches light.'),
    ('Photosynthesis key words', 3, 'Which gas do plants take in?', 'Carbon dioxide.'),
    ('Photosynthesis key words', 4, 'Where in the cell does it happen?', 'In the chloroplasts.'),
    ('Electricity: units and symbols', 1, 'What is the unit of current?', 'The ampere (A).'),
    ('Electricity: units and symbols', 2, 'What is the unit of resistance?', 'The ohm (Ω).'),
    ('Electricity: units and symbols', 3, 'Say Ohm''s law as a formula.', 'V = I x R. Voltage = current x resistance.'),
    ('Newton''s laws', 1, 'What does the first law say?', 'An object keeps its motion unless a force acts on it.'),
    ('Newton''s laws', 2, 'What does the second law say?', 'Force = mass x acceleration.'),
    ('Newton''s laws', 3, 'What does the third law say?', 'Every action has an equal and opposite reaction.'),
    ('Parts of a computer', 1, 'What does the CPU do?', 'It follows instructions and does the calculations.'),
    ('Parts of a computer', 2, 'What happens to RAM when you switch off?', 'It becomes empty.'),
    ('Parts of a computer', 3, 'What is an SSD for?', 'It keeps files for a long time.')
),
inserted AS (
    INSERT INTO flashcard_sets (course_id, topic_id, owner_id, title, language, source, visibility, status)
    SELECT c.id, t.id, c.lecturer_id, s.title, 'EN', s.source, 'SHARED', s.status
    FROM sets s
    JOIN courses c ON c.course_code = s.code
    JOIN course_topics t ON t.course_id = c.id AND t.name = s.topic
    RETURNING id, title)
INSERT INTO flashcards (set_id, front, back, order_no)
SELECT i.id, k.front, k.back, k.n FROM inserted i JOIN cards k ON k.title = i.title;
