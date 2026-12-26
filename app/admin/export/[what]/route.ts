import { today } from "@/lib/dates";
import { query } from "@/lib/db";
import { requireOwner } from "@/lib/staff";

const sheets: Record<string, string> = {
  customers: "SELECT name, phone, email, whatsapp_opt_in AS whatsapp_agreed, notes, created_at::date::text AS since FROM customers ORDER BY id",
  enquiries: "SELECT e.ref, e.type, e.status, e.subject, e.contact_name AS name, c.phone, e.contact_email AS email, e.message, e.date AS asked_for, e.slot AS time, s.name AS handled_by, e.created_at::date::text AS received FROM enquiries e JOIN customers c ON c.id=e.customer_id LEFT JOIN staff_users s ON s.id=e.assigned_to ORDER BY e.id",
  bookings: "SELECT b.ref, b.status, b.service_name AS service, b.place, b.date, b.slot AS time, b.contact_name AS name, c.phone, v.make, v.model, v.registration, b.address, b.pincode, h.work, h.amount, b.created_at::date::text AS received FROM service_bookings b JOIN customers c ON c.id=b.customer_id JOIN customer_vehicles v ON v.id=b.customer_vehicle_id LEFT JOIN vehicle_service_history h ON h.booking_id=b.id ORDER BY b.id",
  cars: "SELECT id, make, model, variant, year, km, price, body, fuel, transmission, colour, state, owners, insurance_until::text, status, published, demo, created_at::date::text AS listed, sold_on::text FROM vehicles ORDER BY id",
};
/** Quotes a value, and stops a spreadsheet running customer text as a formula. */
const cell = (v: unknown) => { const s = v === null || v === undefined ? "" : String(v); return `"${(/^[=@\t\r]|^[+-](?!\d+$)/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };

/** Owner only: these files hold customers' names and numbers. */
export async function GET(_: Request, { params }: RouteContext<"/admin/export/[what]">) {
  await requireOwner();
  const { what } = await params;
  if (!Object.hasOwn(sheets, what)) return new Response("Not found", { status: 404 });
  const rows = await query<Record<string, unknown>>(sheets[what]);
  const heads = Object.keys(rows[0] ?? { "Nothing yet": "" });
  // The mark at the start tells Excel the file is UTF-8.
  const csv = "\uFEFF" + [heads, ...rows.map((r) => heads.map((h) => r[h]))].map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="motravex-${what}-${today()}.csv"`, "Cache-Control": "no-store" } });
}
