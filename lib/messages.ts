import { query } from "./db.ts";
import { deliver, plainText, type Received } from "./mail.ts";

export type Message = { id: number; thread: string; direction: "in" | "out"; sender_name: string; subject: string; body: string; read_at: Date | null; created_at: Date; author: string | null; ref: string | null };
export type Thread = { thread: string; subject: string; body: string; direction: "in" | "out"; created_at: Date; unread: number; name: string; customer_id: number | null };

/** The latest message of each conversation, newest first. */
export const listThreads = (unreadOnly = false) => query<Thread>(`
  SELECT * FROM (
    SELECT DISTINCT ON (m.thread) m.thread, m.subject, m.body, m.direction, m.created_at,
      (SELECT count(*)::int FROM messages WHERE thread=m.thread AND direction='in' AND read_at IS NULL) AS unread,
      coalesce(c.name, (SELECT sender_name FROM messages WHERE thread=m.thread AND direction='in' AND sender_name <> '' ORDER BY id DESC LIMIT 1), m.thread) AS name, c.id AS customer_id
    FROM messages m LEFT JOIN LATERAL (SELECT id, name FROM customers WHERE lower(email)=m.thread ORDER BY id LIMIT 1) c ON true
    ORDER BY m.thread, m.id DESC) t
  WHERE NOT $1 OR unread > 0 ORDER BY created_at DESC LIMIT 200`, [unreadOnly]);

export const messagesWith = (thread: string) => query<Message>(`
  SELECT m.*, s.name AS author, coalesce(e.ref, b.ref) AS ref FROM messages m LEFT JOIN staff_users s ON s.id=m.staff_id
  LEFT JOIN enquiries e ON e.id=m.enquiry_id LEFT JOIN service_bookings b ON b.id=m.booking_id WHERE m.thread=$1 ORDER BY m.id`, [thread.toLowerCase()]);

export const unreadCount = async () => (await query<{ n: number }>("SELECT count(*)::int AS n FROM messages WHERE direction='in' AND read_at IS NULL"))[0].n;
export const markRead = (thread: string) => query("UPDATE messages SET read_at=now() WHERE thread=$1 AND direction='in' AND read_at IS NULL", [thread.toLowerCase()]);

export type About = { enquiryId?: number | null; bookingId?: number | null };
/** Sends an email and keeps a copy. `staffId` is null when the site writes by itself. */
export async function sendMessage(m: { to: string; subject: string; body: string; staffId: number | null } & About) {
  const thread = m.to.toLowerCase();
  const earlier = await query<{ message_id: string }>("SELECT message_id FROM messages WHERE thread=$1 AND message_id IS NOT NULL ORDER BY id DESC LIMIT 5", [thread]);
  const id = await deliver({ to: m.to, subject: m.subject, text: m.body, replyingTo: earlier.map((x) => x.message_id).reverse() });
  await query("INSERT INTO messages (thread, direction, subject, body, enquiry_id, booking_id, staff_id, provider_id) VALUES ($1,'out',$2,$3,$4,$5,$6,$7)",
    [thread, m.subject, m.body, m.enquiryId ?? null, m.bookingId ?? null, m.staffId, id]);
}

/** Files a received email. It is tied to a request only when the subject names it and the sender is the person who made it. */
export async function fileReceived(mail: Received) {
  const from = mail.from.replace(/^.*<|>.*$/g, "").trim().toLowerCase();
  const name = (mail.headers?.from ?? mail.from).replace(/<.*$/, "").replace(/"/g, "").trim();
  const ref = mail.subject?.toUpperCase().match(/MX[EB]-[A-Z0-9]{6}/)?.[0] ?? null;
  await query(`INSERT INTO messages (thread, direction, sender_name, subject, body, provider_id, message_id, enquiry_id, booking_id)
    VALUES ($1,'in',$2,$3,$4,$5,$6, (SELECT id FROM enquiries WHERE ref=$7 AND lower(contact_email)=$1), (SELECT id FROM service_bookings WHERE ref=$7 AND lower(contact_email)=$1)) ON CONFLICT (provider_id) DO NOTHING`,
    [from.slice(0, 254), (name.includes("@") ? "" : name).slice(0, 120), (mail.subject || "No subject").slice(0, 300), (mail.text?.trim() || plainText(mail.html ?? "") || "This email had no text.").slice(0, 50_000), mail.id, mail.message_id, ref]);
}
