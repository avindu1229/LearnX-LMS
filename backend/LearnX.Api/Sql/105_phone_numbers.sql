-- Module 1: the phone number of a user. Accounts made before this change have none.
ALTER TABLE users ADD COLUMN phone varchar(20);
