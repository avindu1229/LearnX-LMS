-- Module 2: Add platform/provider for live classes (Zoom, Google Meet, Teams, YouTube Live) and recordings (YouTube, Google Drive)

ALTER TABLE course_contents
    ADD COLUMN IF NOT EXISTS platform varchar(30);
