-- Customers sign in with their mobile number and a code sent to it by SMS.

-- The latest code asked for, one per number. Only a keyed hash of the code is kept.
CREATE TABLE sign_in_codes (
  phone TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL,
  tries INTEGER NOT NULL DEFAULT 0,          -- wrong guesses at this code
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);

-- A customer signed in on one device. The token itself lives only in the cookie.
CREATE TABLE customer_sessions (
  token_hash TEXT PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX customer_sessions_customer ON customer_sessions (customer_id);

ALTER TABLE customers ADD COLUMN last_sign_in TIMESTAMPTZ;
