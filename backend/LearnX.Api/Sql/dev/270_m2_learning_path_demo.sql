-- DEMO DATA ONLY (runs when SEED_DEMO_DATA=true). Owner: M2.
-- Fills the learning path with more topics and notes, and adds an ICT and an English course.
-- Does nothing if the demo lecturer does not exist.

-- 1. Two more subjects and courses. The English course is a draft, so the admin page shows every status.
INSERT INTO subjects (name, description)
SELECT x.name, x.info FROM (VALUES ('ICT', 'O/L ICT'), ('English', 'O/L English')) AS x(name, info)
WHERE EXISTS (SELECT 1 FROM users WHERE email = 'lecturer@learnx.local')
ON CONFLICT DO NOTHING;

INSERT INTO courses (subject_id, lecturer_id, course_code, title, description, semester, academic_year,
                     price_lkr, status)
SELECT s.id, u.id, x.code, x.title, x.info, 'Term 1', '2026/2027', x.price, x.status
FROM (VALUES
    ('ICT', 'ICT-101', 'ICT for beginners', 'Computers, networks and your first program', 2000, 'PUBLISHED'),
    ('English', 'ENG-101', 'Everyday English', 'Speak and write with confidence', 1800, 'DRAFT')
) AS x(subject, code, title, info, price, status)
JOIN subjects s ON s.name = x.subject
JOIN users u ON u.email = 'lecturer@learnx.local'
ON CONFLICT DO NOTHING;

-- 2. More topics. A topic that already exists is not added again.
INSERT INTO course_topics (course_id, name, description, order_no)
SELECT c.id, x.name, x.info, x.n
FROM (VALUES
    ('SCI-101', 'Forces and motion', 'Why things move, stop and fall', 4),
    ('SCI-101', 'The human body', 'Organs that work together', 5),
    ('ICT-101', 'Inside a computer', 'The parts and what they do', 1),
    ('ICT-101', 'Networks and the internet', 'How computers talk to each other', 2),
    ('ICT-101', 'Your first program', 'Think in small steps', 3),
    ('ENG-101', 'Greetings', 'Meet and greet people', 1)
) AS x(code, name, info, n)
JOIN courses c ON c.course_code = x.code
WHERE NOT EXISTS (SELECT 1 FROM course_topics t WHERE t.course_id = c.id AND t.name = x.name);

-- 3. One short note for each topic, saved for search and the AI too.
WITH notes (code, topic, title, body) AS (VALUES
    ('SCI-101', 'Matter', 'Solids, liquids and gases', 'Matter is anything that has mass and takes up space. In a solid the particles are close together and only vibrate. In a liquid they slide past each other. In a gas they move freely and fill the container. Heating a solid melts it. Heating a liquid makes it evaporate.'),
    ('SCI-101', 'Forces and motion', 'Newton''s three laws', 'A force is a push or a pull and is measured in newtons (N). First law: an object keeps its motion unless a force acts on it. Second law: force = mass x acceleration. Third law: every action has an equal and opposite reaction. Friction is a force that slows things down.'),
    ('MAT-101', 'Algebra', 'Solving simple equations', 'An equation says that two sides are equal. To solve it, do the same thing to both sides. Example: 2x + 3 = 11. Subtract 3 from both sides: 2x = 8. Divide both sides by 2: x = 4. Check the answer: 2 x 4 + 3 = 11.'),
    ('MAT-101', 'Geometry', 'Triangles and angles', 'The three angles of a triangle add up to 180 degrees. An equilateral triangle has three equal sides and three angles of 60 degrees. In a right-angled triangle, the square of the longest side equals the sum of the squares of the other two sides (Pythagoras).'),
    ('ICT-101', 'Inside a computer', 'CPU, memory and storage', 'The CPU follows instructions and does the calculations. RAM is fast memory for the work you do now, and it is empty after you switch off. Storage, such as an SSD, keeps files for a long time. Input devices send data in. Output devices show results.'),
    ('ICT-101', 'Networks and the internet', 'How a web page reaches you', 'A network connects computers. The internet connects networks all over the world. Every device has an IP address. DNS changes a name like example.com into an IP address. Your browser asks a server for a page, and the server sends it back in small packets.'),
    ('ICT-101', 'Your first program', 'Steps, choices and loops', 'A program is a list of steps. A variable keeps a value. An if statement makes a choice. A loop repeats steps. Before you write code, write the steps in plain words. This plan is called an algorithm.')
),
inserted AS (
    INSERT INTO course_materials (course_id, topic_id, title, kind, note_text, language, status, text_status,
                                  uploaded_by, published_at)
    SELECT c.id, t.id, n.title, 'NOTE', n.body, 'EN', 'PUBLISHED', 'INDEXED', c.lecturer_id, now()
    FROM notes n
    JOIN courses c ON c.course_code = n.code
    JOIN course_topics t ON t.course_id = c.id AND t.name = n.topic
    RETURNING id, course_id, topic_id, note_text)
INSERT INTO material_sections (material_id, course_id, topic_id, page_number, section_no, section_text)
SELECT id, course_id, topic_id, NULL, 1, note_text FROM inserted;

-- 4. The demo student also learns ICT.
INSERT INTO enrollments (student_id, course_id, status, source)
SELECT u.id, c.id, 'ACTIVE', 'SEED' FROM users u, courses c
WHERE u.email = 'student@learnx.local' AND c.course_code = 'ICT-101'
ON CONFLICT DO NOTHING;
