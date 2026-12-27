-- Module 5: a deleted announcement now takes its notifications with it. This removes the ones that stayed behind before.
-- Notifications without an announcement number (demo data) stay.
DELETE FROM notifications n WHERE n.reference_type = 'ANNOUNCEMENT' AND n.reference_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM announcements a WHERE a.id = n.reference_id);
