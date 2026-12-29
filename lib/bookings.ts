import { type Contact, customerFor, customerVehicleFor } from "./customers.ts";
import { type Query, query, transaction } from "./db.ts";
import { addNote } from "./enquiries.ts";
import { bookingLabel, bookingMoves, type BookingStatus, customerCanCancel, type Place } from "./options.ts";
import { FlowError, newRef } from "./refs.ts";
import { claimSlot } from "./slots.ts";

export type Booking = {
  id: number; ref: string; status: BookingStatus; customer_id: number; contact_name: string; customer_vehicle_id: number; service_id: number | null; service_name: string;
  message: string; date: string; slot: string; assigned_to: number | null; created_at: Date;
  phone: string; email: string; contact_email: string; whatsapp_opt_in: boolean; assignee: string | null;
  make: string; model: string; year: number | null; registration: string; km: number | null; place: Place; address: string; pincode: string; parking: string; service_slug: string | null;
  pin_lat: number | null; pin_lng: number | null;
};
export type NewBooking = {
  contact: Contact; serviceId: number; date: string; slot: string; message: string;
  vehicle: { make: string; model: string; year: number | null; registration: string; km: number | null };
  /** Set for a visit to the customer; left out for the workshop. */
  visit?: { address: string; pincode: string; parking: string; pin?: { lat: number; lng: number } };
};

export function createBooking(b: NewBooking): Promise<string> {
  return transaction(async (q) => {
    await claimSlot(q, b.visit ? "home" : "service", b.date, b.slot);
    const [service] = await q<{ name: string; at_home: boolean }>("SELECT name, at_home FROM services WHERE id=$1 AND published", [b.serviceId]);
    if (!service) throw new FlowError("That service is no longer offered. Please choose another.");
    if (b.visit && !service.at_home) throw new FlowError(`${service.name} needs the workshop. Choose "Bring it to us" instead.`);
    const customerId = await customerFor(q, b.contact);
    const vehicleId = await customerVehicleFor(q, customerId, b.vehicle);
    const ref = newRef("B");
    await q(
      `INSERT INTO service_bookings (ref,customer_id,contact_name,customer_vehicle_id,service_id,service_name,message,date,slot,place,address,pincode,parking,contact_email,pin_lat,pin_lng) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
      [ref, customerId, b.contact.name, vehicleId, b.serviceId, service.name, b.message, b.date, b.slot, b.visit ? "home" : "workshop", b.visit?.address ?? "", b.visit?.pincode ?? "", b.visit?.parking ?? "", b.contact.email, b.visit?.pin?.lat ?? null, b.visit?.pin?.lng ?? null],
    );
    return ref;
  });
}

const select = `SELECT b.*, c.phone, c.email, c.whatsapp_opt_in, s.name AS assignee, cv.make, cv.model, cv.year, cv.registration, cv.km, sv.slug AS service_slug
  FROM service_bookings b JOIN customers c ON c.id=b.customer_id JOIN customer_vehicles cv ON cv.id=b.customer_vehicle_id
  LEFT JOIN staff_users s ON s.id=b.assigned_to LEFT JOIN services sv ON sv.id=b.service_id AND sv.published`;

export const bookingByRef = async (ref: string): Promise<Booking | undefined> => (await query<Booking>(`${select} WHERE b.ref=$1`, [ref]))[0];

type Held = { id: number; status: BookingStatus; date: string; slot: string; assigned_to: number | null; customer_vehicle_id: number; place: Place };
/** Reads a booking and holds it until the transaction ends, so changes happen one at a time. */
async function hold(q: Query, ref: string, seen?: string) {
  const [b] = await q<Held>("SELECT id, status, date, slot, assigned_to, customer_vehicle_id, place FROM service_bookings WHERE ref=$1 FOR UPDATE", [ref]);
  if (!b) throw new FlowError("We can't find that booking.");
  if (seen && b.status !== seen) throw new FlowError("This booking has just been updated. Reload to see the latest.");
  return b;
}

export function cancelBooking(ref: string): Promise<void> {
  return transaction(async (q) => {
    const b = await hold(q, ref);
    if (!customerCanCancel(b.status)) throw new FlowError("This booking can't be cancelled online any more. Please contact us.");
    await q("UPDATE service_bookings SET status='cancelled', updated_at=now() WHERE id=$1", [b.id]);
    await addNote(q, { bookingId: b.id }, null, "change", "Cancelled by the customer");
  });
}

/* Staff only below. */

/** What is on in the workshop, on the road and in the showroom between two days. */
export const schedule = (from: string, to: string) => query<{ ref: string; date: string; slot: string; kind: Place | "viewing"; title: string; name: string; status: string; assignee: string | null }>(`
  SELECT t.*, s.name AS assignee FROM (
    SELECT b.ref, b.date, b.slot, b.place AS kind, b.service_name || ', ' || cv.make || ' ' || cv.model AS title, b.contact_name AS name, b.status, b.assigned_to FROM service_bookings b JOIN customer_vehicles cv ON cv.id=b.customer_vehicle_id WHERE b.status NOT IN ('rejected','cancelled')
    UNION ALL SELECT ref, date, slot, 'viewing', subject, contact_name, status, assigned_to FROM enquiries WHERE type='viewing' AND date IS NOT NULL AND status <> 'closed'
  ) t LEFT JOIN staff_users s ON s.id=t.assigned_to WHERE date BETWEEN $1 AND $2 ORDER BY date, slot, ref`, [from, to]);

export function listBookings(f: { status?: string; customerId?: number } = {}): Promise<Booking[]> {
  const where = ["true"];
  const args: unknown[] = [];
  if (f.status === "open") where.push("b.status IN ('pending','confirmed','in_progress')");
  else if (f.status) where.push(`b.status=$${args.push(f.status)}`);
  if (f.customerId) where.push(`b.customer_id=$${args.push(f.customerId)}`);
  return query(`${select} WHERE ${where.join(" AND ")} ORDER BY b.date ${f.status === "open" ? "ASC" : "DESC"}, b.slot, b.id LIMIT 200`, args);
}

export function moveBooking(ref: string, staffId: number, seen: BookingStatus, to: BookingStatus): Promise<void> {
  return transaction(async (q) => {
    const b = await hold(q, ref, seen);
    if (to === "completed" || !bookingMoves[b.status].includes(to)) throw new FlowError("That step isn't available now.");
    // Reopening needs the place back.
    if (to === "pending") await claimSlot(q, b.place === "home" ? "home" : "service", b.date, b.slot);
    await q("UPDATE service_bookings SET status=$2, updated_at=now() WHERE id=$1", [b.id, to]);
    await addNote(q, { bookingId: b.id }, staffId, "change", `${bookingLabel(b)} → ${bookingLabel({ ...b, status: to })}`);
  });
}

export type WorkDone = { done_on: string; km: number | null; work: string; amount: number | null; next_service_on: string | null; next_service_km: number | null };
/** Closes the job and adds it to the car's service history, with the next service date for reminders. */
export function completeBooking(ref: string, staffId: number, w: WorkDone): Promise<void> {
  return transaction(async (q) => {
    const b = await hold(q, ref);
    if (!bookingMoves[b.status].includes("completed")) throw new FlowError("Only a confirmed booking can be completed.");
    await q("UPDATE service_bookings SET status='completed', updated_at=now() WHERE id=$1", [b.id]);
    await q("INSERT INTO vehicle_service_history (customer_vehicle_id, booking_id, done_on, km, work, amount) VALUES ($1,$2,$3,$4,$5,$6)",
      [b.customer_vehicle_id, b.id, w.done_on, w.km, w.work, w.amount]);
    await q("UPDATE customer_vehicles SET km=greatest(km, $2), next_service_on=$3, next_service_km=$4 WHERE id=$1",
      [b.customer_vehicle_id, w.km, w.next_service_on, w.next_service_km]);
    await addNote(q, { bookingId: b.id }, staffId, "change", `${bookingLabel(b)} → Completed`);
  });
}

export function rescheduleBooking(ref: string, staffId: number, date: string, slot: string): Promise<void> {
  return transaction(async (q) => {
    const b = await hold(q, ref);
    if (b.status !== "pending" && b.status !== "confirmed") throw new FlowError("Only a pending or confirmed booking can be moved.");
    if (b.date === date && b.slot === slot) return;
    await claimSlot(q, b.place === "home" ? "home" : "service", date, slot);
    await q("UPDATE service_bookings SET date=$2, slot=$3, updated_at=now() WHERE id=$1", [b.id, date, slot]);
    await addNote(q, { bookingId: b.id }, staffId, "change", `Moved from ${b.date} ${b.slot} to ${date} ${slot}`);
  });
}

export const assignBooking = (ref: string, staffId: number | null) => query("UPDATE service_bookings SET assigned_to=$2, updated_at=now() WHERE ref=$1", [ref, staffId]);
