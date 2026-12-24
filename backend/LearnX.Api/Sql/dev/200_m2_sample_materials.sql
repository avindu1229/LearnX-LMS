-- DEMO DATA ONLY (runs when SEED_DEMO_DATA=true). Owner: M2.
-- Sample notes for the demo course SCI-101 so "Ask My Course", summaries and search have text to work with.
-- Does nothing if the demo lecturer / course does not exist.

WITH lec AS (SELECT id FROM users WHERE email = 'lecturer@learnx.local'),
     topic AS (
        SELECT t.id AS topic_id, t.course_id, t.name
        FROM course_topics t JOIN courses c ON c.id = t.course_id
        WHERE c.course_code = 'SCI-101'),
     notes (topic_name, title, language, body) AS (VALUES
        ('Photosynthesis', 'Photosynthesis: short notes', 'EN',
         'Photosynthesis is the process green plants use to make their own food. Using light energy, plants turn carbon dioxide and water into glucose and oxygen. It happens in the chloroplasts, which contain the green pigment chlorophyll. Word equation: carbon dioxide + water -> glucose + oxygen (in the presence of light and chlorophyll). Factors that affect the rate: light intensity, carbon dioxide concentration and temperature.'),
        ('Photosynthesis', 'ප්‍රභාසංශ්ලේෂණය: කෙටි සටහන්', 'SI',
         'ප්‍රභාසංශ්ලේෂණය යනු හරිත ශාක තමන්ගේ ආහාර නිපදවා ගන්නා ක්‍රියාවලියයි. ආලෝක ශක්තිය භාවිතයෙන් කාබන් ඩයොක්සයිඩ් සහ ජලය ග්ලූකෝස් සහ ඔක්සිජන් බවට පත් කරයි. මෙය හරිතලවයේ (chloroplast) සිදු වේ.'),
        ('Electricity', 'Electricity basics', 'EN',
         'Electric current is the flow of charge and is measured in amperes (A). Voltage (potential difference) is measured in volts (V). Resistance is measured in ohms. Ohm''s law: V = I x R. In a series circuit the current is the same everywhere; in a parallel circuit the voltage across each branch is the same.')),
     inserted AS (
        INSERT INTO course_materials (course_id, topic_id, title, kind, note_text, language, status, text_status, uploaded_by, published_at)
        SELECT topic.course_id, topic.topic_id, notes.title, 'NOTE', notes.body, notes.language, 'PUBLISHED', 'INDEXED', lec.id, now()
        FROM notes JOIN topic ON topic.name = notes.topic_name CROSS JOIN lec
        RETURNING id, course_id, topic_id, note_text)
INSERT INTO material_sections (material_id, course_id, topic_id, page_number, section_no, section_text)
SELECT id, course_id, topic_id, NULL, 1, note_text FROM inserted;
