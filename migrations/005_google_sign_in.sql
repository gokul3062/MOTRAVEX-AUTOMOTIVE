-- A customer may also sign in with Google, once they have proved their mobile number.
-- google_sub is Google's permanent ID for the person; their email can change, this can't.
ALTER TABLE customers ADD COLUMN google_sub TEXT UNIQUE;
