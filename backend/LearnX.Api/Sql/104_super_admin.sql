-- Module 1: a super admin is an admin who may also create and suspend other admins.
-- The backend gives this to the admin from ADMIN_EMAIL (.env) when it starts.
ALTER TABLE users ADD COLUMN is_super_admin boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD CONSTRAINT users_super_admin_is_admin CHECK (NOT is_super_admin OR role = 'admin');
