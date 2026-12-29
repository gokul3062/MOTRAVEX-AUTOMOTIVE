import { type Query, query } from "./db.ts";
import type { HistoryEntry } from "./vehicles.ts";

export type Contact = { name: string; phone: string; email: string; whatsapp: boolean };
export type Customer = { id: number; phone: string; name: string; email: string; whatsapp_opt_in: boolean; notes: string; created_at: Date; last_sign_in: Date | null; google_sub: string | null };
export type CustomerVehicle = {
  id: number; customer_id: number; make: string; model: string; year: number | null; registration: string; km: number | null;
  next_service_on: string | null; next_service_km: number | null;
};

/**
 * One record per phone number. Anyone can type a number into a form, so a repeat visit only fills gaps
 * (such as the name of someone who signed in before booking) and never overwrites what is already on file.
 */
export async function customerFor(q: Query, c: Contact): Promise<number> {
  const [{ id }] = await q<{ id: number }>(
    `INSERT INTO customers (phone, name, email, whatsapp_opt_in) VALUES ($1,$2,$3,$4)
     ON CONFLICT (phone) DO UPDATE SET name = coalesce(nullif(customers.name,''), excluded.name), email = coalesce(nullif(customers.email,''), excluded.email),
       whatsapp_opt_in = customers.whatsapp_opt_in OR excluded.whatsapp_opt_in RETURNING id`,
    [c.phone, c.name, c.email, c.whatsapp],
  );
  return id;
}

export const plate = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** Finds the customer's car by registration, or by make and model when none is given; adds it if new. */
export async function customerVehicleFor(q: Query, customerId: number, v: { make: string; model: string; year: number | null; registration: string; km: number | null }) {
  const reg = plate(v.registration);
  const [known] = await q<{ id: number }>(
    `SELECT id FROM customer_vehicles WHERE customer_id=$1 AND (CASE WHEN $2 <> '' AND registration <> '' THEN registration=$2
       ELSE lower(make)=lower($3) AND lower(model)=lower($4) END) ORDER BY id DESC LIMIT 1`, [customerId, reg, v.make, v.model]);
  if (known) return known.id;
  const [{ id }] = await q<{ id: number }>(
    "INSERT INTO customer_vehicles (customer_id, make, model, year, registration, km) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id",
    [customerId, v.make, v.model, v.year, reg, v.km]);
  return id;
}

export const customerVehicleHistory = (customerVehicleId: number) =>
  query<HistoryEntry>("SELECT id, done_on, km, work, amount FROM vehicle_service_history WHERE customer_vehicle_id=$1 ORDER BY done_on DESC, id DESC", [customerVehicleId]);

/* Staff only below. */

export const listCustomers = (search = "") =>
  query<Customer & { cars: number; bookings: number; enquiries: number }>(
    `SELECT c.*, (SELECT count(*)::int FROM customer_vehicles WHERE customer_id=c.id) AS cars,
       (SELECT count(*)::int FROM service_bookings WHERE customer_id=c.id) AS bookings,
       (SELECT count(*)::int FROM enquiries WHERE customer_id=c.id) AS enquiries
     FROM customers c WHERE $1='' OR c.name ILIKE '%'||$1||'%' OR c.phone LIKE '%'||$1||'%'
       OR EXISTS (SELECT 1 FROM customer_vehicles WHERE customer_id=c.id AND registration <> '' AND registration = $2)
     ORDER BY c.id DESC LIMIT 200`, [search, plate(search)]);
export const customerById = async (id: number): Promise<Customer | undefined> => (await query<Customer>("SELECT * FROM customers WHERE id=$1", [id]))[0];
export const updateCustomer = (id: number, c: Pick<Customer, "name" | "email" | "whatsapp_opt_in" | "notes">) =>
  query("UPDATE customers SET name=$2, email=$3, whatsapp_opt_in=$4, notes=$5 WHERE id=$1", [id, c.name, c.email, c.whatsapp_opt_in, c.notes]);

export const customerVehicles = (customerId: number) =>
  query<CustomerVehicle>("SELECT * FROM customer_vehicles WHERE customer_id=$1 ORDER BY id DESC", [customerId]);
export const updateCustomerVehicle = (customerId: number, id: number, v: Omit<CustomerVehicle, "id" | "customer_id">) =>
  query(`UPDATE customer_vehicles SET make=$3, model=$4, year=$5, registration=$6, km=$7, next_service_on=$8, next_service_km=$9 WHERE customer_id=$1 AND id=$2`,
    [customerId, id, v.make, v.model, v.year, plate(v.registration), v.km, v.next_service_on, v.next_service_km]);

export type Reminder = CustomerVehicle & { name: string; phone: string; last_sent: Date | null };
/** Customers who agreed to WhatsApp messages and whose next service falls within a month, or is overdue. */
export const dueReminders = () =>
  query<Reminder>(
    `SELECT cv.*, c.name, c.phone, (SELECT max(created_at) FROM customer_notifications WHERE customer_vehicle_id=cv.id) AS last_sent
     FROM customer_vehicles cv JOIN customers c ON c.id=cv.customer_id
     WHERE c.whatsapp_opt_in AND (cv.next_service_on <= current_date + 30 OR cv.km >= cv.next_service_km - 500)
     ORDER BY cv.next_service_on NULLS LAST LIMIT 50`);
export const logNotification = (n: { customerId: number; vehicleId: number | null; body: string; staffId: number }) =>
  query("INSERT INTO customer_notifications (customer_id, customer_vehicle_id, body, staff_id) VALUES ($1,$2,$3,$4)", [n.customerId, n.vehicleId, n.body, n.staffId]);
export const notificationsFor = (customerId: number) =>
  query<{ id: number; body: string; created_at: Date }>("SELECT id, body, created_at FROM customer_notifications WHERE customer_id=$1 ORDER BY id DESC LIMIT 50", [customerId]);
