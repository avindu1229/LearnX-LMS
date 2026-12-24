-- DEMO DATA ONLY. The demo courses are made after the table, so their grade is filled in here (owner: M2).
UPDATE courses SET grade = substring(title FROM '(?i)grade (1[0-3]|[1-9])\y')::smallint WHERE grade IS NULL;
