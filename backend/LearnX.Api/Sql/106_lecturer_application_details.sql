-- Module 1: more details about a lecturer, so that the admin can judge an application.
-- They may be empty, because older lecturer accounts do not have them.
ALTER TABLE lecturer_profiles ADD COLUMN workplace varchar(150);
ALTER TABLE lecturer_profiles ADD COLUMN years_experience integer CHECK (years_experience BETWEEN 0 AND 60);
ALTER TABLE lecturer_profiles ADD COLUMN about_teaching varchar(1000);
ALTER TABLE lecturer_profiles ADD COLUMN profile_link varchar(300);
ALTER TABLE lecturer_profiles ADD COLUMN qualification_level varchar(10)
    CHECK (qualification_level IN ('DIPLOMA', 'BACHELOR', 'MASTER', 'DOCTORATE', 'OTHER'));
