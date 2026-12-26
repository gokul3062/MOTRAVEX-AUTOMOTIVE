-- Service at the customer's home.
ALTER TABLE services ADD COLUMN at_home BOOLEAN NOT NULL DEFAULT false;
UPDATE services SET at_home = true WHERE slug IN ('general-servicing', 'diagnostics', 'car-detailing');
ALTER TABLE service_bookings
  ADD COLUMN place TEXT NOT NULL DEFAULT 'workshop' CHECK (place IN ('workshop', 'home')),
  ADD COLUMN address TEXT NOT NULL DEFAULT '',
  ADD COLUMN pincode TEXT NOT NULL DEFAULT '',
  ADD COLUMN parking TEXT NOT NULL DEFAULT '',
  ADD CHECK (place = 'workshop' OR address <> '');

-- When a car was sold, for the sales figures.
ALTER TABLE vehicles ADD COLUMN sold_on DATE;
UPDATE vehicles SET sold_on = updated_at::date WHERE status = 'sold';

-- Email with customers. thread is the other person's address, in lower case.
CREATE TABLE messages (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  thread TEXT NOT NULL CHECK (thread = lower(thread)),
  direction TEXT NOT NULL CHECK (direction IN ('in', 'out')),
  sender_name TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  enquiry_id INTEGER REFERENCES enquiries ON DELETE SET NULL,
  booking_id INTEGER REFERENCES service_bookings ON DELETE SET NULL,
  staff_id INTEGER REFERENCES staff_users ON DELETE SET NULL,  -- null: sent by the site, or received
  provider_id TEXT UNIQUE,                       -- the mail service's ID; stops a repeated delivery being stored twice
  message_id TEXT,                               -- the email's own Message-ID, so replies stay in one conversation
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX messages_thread ON messages (thread, id);
CREATE INDEX messages_unread ON messages (id) WHERE direction = 'in' AND read_at IS NULL;

-- One row per page opened. visitor is a keyed hash that changes every day, so nobody can be followed.
CREATE TABLE page_views (
  day DATE NOT NULL,
  visitor TEXT NOT NULL,
  path TEXT NOT NULL,
  vehicle_id INTEGER REFERENCES vehicles ON DELETE CASCADE,
  source TEXT NOT NULL DEFAULT 'Direct',
  phone BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX page_views_day ON page_views (day);

-- What Indian buyers ask first. state is the RTO code's first two letters, such as TN; blank means not recorded.
ALTER TABLE vehicles
  ADD COLUMN state TEXT NOT NULL DEFAULT '',
  ADD COLUMN insurance_until DATE,
  ADD COLUMN emission TEXT NOT NULL DEFAULT '';

-- The address given with this request. Updates about it go here, never to an address someone else typed against the same phone number.
ALTER TABLE enquiries ADD COLUMN contact_email TEXT NOT NULL DEFAULT '';
ALTER TABLE service_bookings ADD COLUMN contact_email TEXT NOT NULL DEFAULT '';
UPDATE enquiries e SET contact_email = c.email FROM customers c WHERE c.id = e.customer_id;
UPDATE service_bookings b SET contact_email = c.email FROM customers c WHERE c.id = b.customer_id;
