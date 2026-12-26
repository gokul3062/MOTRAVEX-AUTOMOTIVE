-- Conventions: amounts are whole rupees; phones are stored as +<country><number>;
-- appointment date and slot are plain text, as read in India. See docs/database.md.

CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);

-- Recent sign-in and form attempts. who is a keyed hash, never an address.
CREATE TABLE IF NOT EXISTS attempts (who TEXT NOT NULL, at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS attempts_who ON attempts (who, at);

CREATE TABLE staff_users (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username TEXT NOT NULL UNIQUE CHECK (username = lower(username)),
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('owner', 'staff')),
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE staff_sessions (
  token_hash TEXT PRIMARY KEY,
  staff_id INTEGER NOT NULL REFERENCES staff_users ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE vehicles (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  make TEXT NOT NULL,
  model TEXT NOT NULL,
  variant TEXT NOT NULL DEFAULT '',
  year INTEGER NOT NULL CHECK (year BETWEEN 1900 AND 2100),
  km INTEGER NOT NULL CHECK (km >= 0),
  price INTEGER CHECK (price > 0),               -- null: price on request
  body TEXT NOT NULL,
  fuel TEXT NOT NULL,
  transmission TEXT NOT NULL,
  colour TEXT NOT NULL DEFAULT '',
  interior TEXT NOT NULL DEFAULT '',
  engine TEXT NOT NULL DEFAULT '',
  power_bhp INTEGER,
  torque_nm INTEGER,
  drivetrain TEXT NOT NULL DEFAULT '',
  seats INTEGER,
  owners INTEGER,                                -- null: not recorded
  registered TEXT NOT NULL DEFAULT '',
  overview TEXT NOT NULL DEFAULT '',
  condition TEXT NOT NULL DEFAULT '',
  inspection TEXT NOT NULL DEFAULT '',
  warranty TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'reserved', 'sold')),
  published BOOLEAN NOT NULL DEFAULT false,
  featured BOOLEAN NOT NULL DEFAULT false,
  demo BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX vehicles_public ON vehicles (id DESC) WHERE published AND status <> 'sold';

CREATE TABLE vehicle_media (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  vehicle_id INTEGER NOT NULL REFERENCES vehicles ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('exterior', 'interior', 'spin', 'video', 'model')),
  file TEXT NOT NULL UNIQUE,                     -- Cloudinary public ID, or a path under /public
  position INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX vehicle_media_order ON vehicle_media (vehicle_id, kind, position, id);

CREATE TABLE services (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  includes TEXT[] NOT NULL DEFAULT '{}',
  duration TEXT NOT NULL DEFAULT '',             -- blank: not confirmed
  price_from INTEGER CHECK (price_from > 0),     -- null: not confirmed
  image TEXT,
  before_image TEXT,
  after_image TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE customers (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  phone TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  whatsapp_opt_in BOOLEAN NOT NULL DEFAULT false,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE customer_vehicles (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers ON DELETE CASCADE,
  make TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER,
  registration TEXT NOT NULL DEFAULT '',
  km INTEGER,
  next_service_on DATE,
  next_service_km INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX customer_vehicles_customer ON customer_vehicles (customer_id);

CREATE TABLE enquiries (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('vehicle', 'viewing', 'sell', 'general')),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'viewing_confirmed', 'negotiating', 'won', 'closed')),
  customer_id INTEGER NOT NULL REFERENCES customers,
  contact_name TEXT NOT NULL,                    -- as given this time; may differ from the customer record
  vehicle_id INTEGER REFERENCES vehicles ON DELETE SET NULL,
  subject TEXT NOT NULL,                         -- kept, so the enquiry still reads right if the car is removed
  message TEXT NOT NULL DEFAULT '',
  details JSONB NOT NULL DEFAULT '{}',
  date TEXT,
  slot TEXT,
  assigned_to INTEGER REFERENCES staff_users ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX enquiries_customer ON enquiries (customer_id);
CREATE INDEX enquiries_vehicle ON enquiries (vehicle_id);
CREATE INDEX enquiries_status ON enquiries (status, created_at DESC);

CREATE TABLE service_bookings (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'in_progress', 'completed', 'rejected', 'cancelled')),
  customer_id INTEGER NOT NULL REFERENCES customers,
  contact_name TEXT NOT NULL,                    -- as given this time; may differ from the customer record
  customer_vehicle_id INTEGER NOT NULL REFERENCES customer_vehicles,
  service_id INTEGER REFERENCES services ON DELETE SET NULL,
  service_name TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  date TEXT NOT NULL,
  slot TEXT NOT NULL,
  assigned_to INTEGER REFERENCES staff_users ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX bookings_slot ON service_bookings (date, slot);
CREATE INDEX bookings_customer ON service_bookings (customer_id);
CREATE INDEX bookings_status ON service_bookings (status, date);

-- The history of an enquiry or booking. staff_id is null when the customer or the site did it.
CREATE TABLE follow_up_notes (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  enquiry_id INTEGER REFERENCES enquiries ON DELETE CASCADE,
  booking_id INTEGER REFERENCES service_bookings ON DELETE CASCADE,
  staff_id INTEGER REFERENCES staff_users ON DELETE SET NULL,
  kind TEXT NOT NULL DEFAULT 'note' CHECK (kind IN ('note', 'call', 'whatsapp', 'email', 'visit', 'change')),
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(enquiry_id, booking_id) = 1)
);
CREATE INDEX notes_enquiry ON follow_up_notes (enquiry_id);
CREATE INDEX notes_booking ON follow_up_notes (booking_id);

-- Documented work, on a car for sale or on a customer's own car.
CREATE TABLE vehicle_service_history (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  vehicle_id INTEGER REFERENCES vehicles ON DELETE CASCADE,
  customer_vehicle_id INTEGER REFERENCES customer_vehicles ON DELETE CASCADE,
  booking_id INTEGER REFERENCES service_bookings ON DELETE SET NULL,
  done_on DATE NOT NULL,
  km INTEGER,
  work TEXT NOT NULL,
  amount INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(vehicle_id, customer_vehicle_id) = 1)
);
CREATE INDEX history_vehicle ON vehicle_service_history (vehicle_id);
CREATE INDEX history_customer_vehicle ON vehicle_service_history (customer_vehicle_id);

-- Messages staff have sent to customers, such as service reminders.
CREATE TABLE customer_notifications (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers ON DELETE CASCADE,
  customer_vehicle_id INTEGER REFERENCES customer_vehicles ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'whatsapp',
  body TEXT NOT NULL,
  staff_id INTEGER REFERENCES staff_users ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX notifications_customer ON customer_notifications (customer_id);
