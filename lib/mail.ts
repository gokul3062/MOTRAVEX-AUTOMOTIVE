import { createHmac, timingSafeEqual } from "node:crypto";
import { FlowError } from "./refs.ts";

/* Email goes through Resend (resend.com). Without its settings the site still works and staff write from their own mail app. */

const api = "https://api.resend.com/emails";
export const mailReady = () => !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
/** Replies come back into the admin only when Resend is set to tell us about them. */
export const repliesReady = () => mailReady() && !!process.env.RESEND_WEBHOOK_SECRET;
const auth = () => ({ Authorization: `Bearer ${process.env.RESEND_API_KEY}` });

export type Outgoing = { to: string; subject: string; text: string; replyingTo?: string[] };
/** Hands one message to Resend and returns its ID. */
export async function deliver({ to, subject, text, replyingTo = [] }: Outgoing): Promise<string> {
  const res = await fetch(api, {
    method: "POST", signal: AbortSignal.timeout(15_000), headers: { ...auth(), "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify({
      from: process.env.MAIL_FROM, to: [to], subject, text, ...(process.env.MAIL_REPLY_TO && { reply_to: process.env.MAIL_REPLY_TO }),
      ...(replyingTo.length && { headers: { "In-Reply-To": replyingTo.at(-1), References: replyingTo.join(" ") } }),
    }),
  });
  if (!res.ok) {
    console.error("Email refused:", res.status, (await res.text()).slice(0, 300));
    throw new FlowError(res.status === 429 ? "The email service is busy. Try again in a minute." : "The email service didn't accept this message. Check the address, and the sender set up in Resend.");
  }
  return (await res.json()).id;
}

export type Received = { id: string; from: string; subject: string; text: string | null; html: string | null; message_id: string | null; headers?: Record<string, string> };
/** Resend's notice of a new email leaves out the message, so it is fetched. */
export async function received(id: string): Promise<Received> {
  const res = await fetch(`${api}/receiving/${encodeURIComponent(id)}`, { headers: auth(), signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`Could not fetch received email: ${res.status}`);
  return res.json();
}

/** Checks that a notice really came from Resend: signed with our secret, and sent within the last five minutes. */
export function noticeIsGenuine(headers: Headers, body: string, secret = process.env.RESEND_WEBHOOK_SECRET, now = Date.now()) {
  const [id, at, marks] = ["svix-id", "svix-timestamp", "svix-signature"].map((h) => headers.get(h) ?? "");
  if (!secret || !id || !marks || !(Math.abs(now / 1000 - Number(at)) < 300)) return false;
  const right = createHmac("sha256", Buffer.from(secret.replace(/^whsec_/, ""), "base64")).update(`${id}.${at}.${body}`).digest();
  return marks.split(" ").some((m) => { const given = Buffer.from(m.replace(/^v1,/, ""), "base64"); return m.startsWith("v1,") && given.length === right.length && timingSafeEqual(given, right); });
}

/** Readable text from an email that came only as HTML. It is shown as text, never as HTML. */
export const plainText = (html: string) => html.replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, "").replace(/<br\s*\/?>|<\/(p|div|tr|li|h\d)>/gi, "\n").replace(/<[^>]+>/g, "")
  .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/[ \t]+/g, " ").replace(/\n\s*\n\s*\n+/g, "\n\n").trim();
