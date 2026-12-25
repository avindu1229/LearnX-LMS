-- Module 1: why the admin approved or rejected a lecturer. The lecturer sees this text.
ALTER TABLE lecturer_profiles ADD COLUMN review_reason varchar(300);
