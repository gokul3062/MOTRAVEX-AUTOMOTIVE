import { query } from "./db.ts";

export type Counts = { available: number; carEnquiries: number; selling: number; pending: number; confirmed: number; unread: number; visitors: number };
export const counts = async (): Promise<Counts> => (await query<Counts>(`SELECT
  (SELECT count(*)::int FROM vehicles WHERE status='available' AND published) AS available,
  (SELECT count(*)::int FROM enquiries WHERE status='new' AND type <> 'sell') AS "carEnquiries",
  (SELECT count(*)::int FROM enquiries WHERE status='new' AND type='sell') AS selling,
  (SELECT count(*)::int FROM service_bookings WHERE status='pending') AS pending,
  (SELECT count(*)::int FROM service_bookings WHERE status='confirmed') AS confirmed,
  (SELECT count(*)::int FROM messages WHERE direction='in' AND read_at IS NULL) AS unread,
  (SELECT count(DISTINCT visitor)::int FROM page_views WHERE day > (now() AT TIME ZONE 'Asia/Kolkata')::date - 7) AS visitors`))[0];

/** Requests by reference, name, car or registration. */
export const findRequests = (text: string) => query<{ ref: string; title: string; name: string }>(`
  SELECT ref, title, name FROM (
    SELECT ref, subject AS title, contact_name AS name, '' AS plate, created_at FROM enquiries
    UNION ALL SELECT b.ref, b.service_name || ', ' || v.make || ' ' || v.model, b.contact_name, v.registration, b.created_at FROM service_bookings b JOIN customer_vehicles v ON v.id=b.customer_vehicle_id
  ) t WHERE ref ILIKE '%'||$1||'%' OR title ILIKE '%'||$1||'%' OR name ILIKE '%'||$1||'%' OR (length($2) > 3 AND plate = $2) ORDER BY created_at DESC LIMIT 30`,
  [text.replace(/[\\%_]/g, "\\$&"), text.toUpperCase().replace(/[^A-Z0-9]/g, "")]);

export type Activity = { at: Date; ref: string; title: string; body: string; author: string | null };
/** New requests and everything staff did with them, latest first. */
export const recentActivity = () => query<Activity>(`
  SELECT * FROM (
    SELECT created_at AS at, ref, subject AS title, 'New request from ' || contact_name AS body, NULL AS author FROM enquiries
    UNION ALL SELECT created_at, ref, service_name, 'New booking from ' || contact_name, NULL FROM service_bookings
    UNION ALL SELECT n.created_at, coalesce(e.ref, b.ref), coalesce(e.subject, b.service_name), n.body, s.name
      FROM follow_up_notes n LEFT JOIN enquiries e ON e.id=n.enquiry_id LEFT JOIN service_bookings b ON b.id=n.booking_id LEFT JOIN staff_users s ON s.id=n.staff_id
  ) t ORDER BY at DESC LIMIT 14`);
