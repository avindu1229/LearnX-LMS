-- DEMO DATA ONLY (runs when SEED_DEMO_DATA=true). Owner: M5.
-- Prices for every published course for this month and next month, from courses.price_lkr.
INSERT INTO course_pricing (course_id, period, price)
SELECT c.id, p.period, CASE WHEN c.price_lkr > 0 THEN c.price_lkr ELSE 2500 END
FROM courses c
CROSS JOIN (VALUES (to_char(now(), 'YYYY-MM')), (to_char(now() + interval '1 month', 'YYYY-MM'))) AS p(period)
WHERE c.status = 'PUBLISHED'
ON CONFLICT (course_id, period) DO NOTHING;
