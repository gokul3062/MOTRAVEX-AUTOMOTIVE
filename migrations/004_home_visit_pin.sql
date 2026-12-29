-- The exact spot for a home visit, when the customer shares their location. Both or neither.
ALTER TABLE service_bookings
  ADD COLUMN pin_lat DOUBLE PRECISION CHECK (pin_lat BETWEEN -90 AND 90),
  ADD COLUMN pin_lng DOUBLE PRECISION CHECK (pin_lng BETWEEN -180 AND 180),
  ADD CHECK ((pin_lat IS NULL) = (pin_lng IS NULL));
