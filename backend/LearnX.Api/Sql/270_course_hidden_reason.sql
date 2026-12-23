-- An admin can hide a course that has a problem (owner: M2).
-- A hidden course has status ARCHIVED and a reason. The lecturer cannot publish it again
-- until an admin shows it, which empties the reason.
ALTER TABLE courses ADD COLUMN hidden_reason varchar(300);
