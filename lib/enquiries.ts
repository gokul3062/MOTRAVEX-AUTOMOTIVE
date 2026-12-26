import { type Contact, customerFor } from "./customers.ts";
import { type Query, query, transaction } from "./db.ts";
import { type EnquiryStatus, enquiryStatusLabel, type EnquiryType } from "./options.ts";
import { FlowError, newRef } from "./refs.ts";
import { claimSlot } from "./slots.ts";

export type Enquiry = {
  id: number; ref: string; type: EnquiryType; status: EnquiryStatus; customer_id: number; contact_name: string; vehicle_id: number | null;
  subject: string; message: string; details: { photos?: string[] } & Record<string, unknown>; date: string | null; slot: string | null;
  assigned_to: number | null; created_at: Date; phone: string; email: string; contact_email: string; whatsapp_opt_in: boolean; assignee: string | null; slug: string | null;
};
export type NewEnquiry = {
  type: EnquiryType; contact: Contact; subject: string; message?: string; vehicleId?: number;
  details?: Record<string, unknown>; date?: string; slot?: string;
};
export type Note = { id: number; kind: string; body: string; created_at: Date; author: string | null };

export function createEnquiry(e: NewEnquiry): Promise<string> {
  return transaction(async (q) => {
    if (e.date && e.slot) await claimSlot(q, "viewing", e.date, e.slot, e.vehicleId);
    const ref = newRef("E");
    await q(
      `INSERT INTO enquiries (ref,type,customer_id,contact_name,vehicle_id,subject,message,details,date,slot,contact_email) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [ref, e.type, await customerFor(q, e.contact), e.contact.name, e.vehicleId ?? null, e.subject, e.message ?? "", JSON.stringify(e.details ?? {}), e.date ?? null, e.slot ?? null, e.contact.email],
    );
    return ref;
  });
}

const select = `SELECT e.*, c.phone, c.email, c.whatsapp_opt_in, s.name AS assignee, v.slug
  FROM enquiries e JOIN customers c ON c.id=e.customer_id LEFT JOIN staff_users s ON s.id=e.assigned_to LEFT JOIN vehicles v ON v.id=e.vehicle_id`;

export const enquiryByRef = async (ref: string): Promise<Enquiry | undefined> => (await query<Enquiry>(`${select} WHERE e.ref=$1`, [ref]))[0];

/* Staff only below. */

export function listEnquiries(f: { type?: string; status?: string; customerId?: number } = {}): Promise<Enquiry[]> {
  const where = ["true"];
  const args: unknown[] = [];
  if (f.type) where.push(`e.type=$${args.push(f.type)}`);
  if (f.status === "open") where.push("e.status NOT IN ('won','closed')");
  else if (f.status) where.push(`e.status=$${args.push(f.status)}`);
  if (f.customerId) where.push(`e.customer_id=$${args.push(f.customerId)}`);
  return query(`${select} WHERE ${where.join(" AND ")} ORDER BY e.id DESC LIMIT 200`, args);
}

export const addNote = (q: Query, on: { enquiryId?: number; bookingId?: number }, staffId: number | null, kind: string, body: string) =>
  q("INSERT INTO follow_up_notes (enquiry_id, booking_id, staff_id, kind, body) VALUES ($1,$2,$3,$4,$5)", [on.enquiryId ?? null, on.bookingId ?? null, staffId, kind, body]);
export const notesFor = (on: { enquiryId?: number; bookingId?: number }) =>
  query<Note>(`SELECT n.id, n.kind, n.body, n.created_at, s.name AS author FROM follow_up_notes n LEFT JOIN staff_users s ON s.id=n.staff_id
    WHERE n.enquiry_id=$1 OR n.booking_id=$2 ORDER BY n.id DESC`, [on.enquiryId ?? null, on.bookingId ?? null]);

/** `seen` is the status on screen. If a colleague has changed it since, nothing is overwritten. */
export function updateEnquiry(ref: string, staffId: number, seen: string, to: { status: EnquiryStatus; assignedTo: number | null }): Promise<void> {
  return transaction(async (q) => {
    const [e] = await q<{ id: number; status: EnquiryStatus; assigned_to: number | null; type: string; vehicle_id: number | null; date: string | null; slot: string | null }>(
      "SELECT id, status, assigned_to, type, vehicle_id, date, slot FROM enquiries WHERE ref=$1 FOR UPDATE", [ref]);
    if (!e) throw new FlowError("That enquiry no longer exists.");
    if (e.status !== seen) throw new FlowError("Someone else has just updated this enquiry. Reload to see the latest.");
    await q("UPDATE enquiries SET status=$2, assigned_to=$3, updated_at=now() WHERE id=$1", [e.id, to.status, to.assignedTo]);
    if (e.status !== to.status) await addNote(q, { enquiryId: e.id }, staffId, "change", `${enquiryStatusLabel[e.status]} → ${enquiryStatusLabel[to.status]}`);
    if (e.assigned_to !== to.assignedTo) {
      const [who] = to.assignedTo ? await q<{ name: string }>("SELECT name FROM staff_users WHERE id=$1", [to.assignedTo]) : [];
      await addNote(q, { enquiryId: e.id }, staffId, "change", who ? `Assigned to ${who.name}` : "Unassigned");
    }
  });
}
