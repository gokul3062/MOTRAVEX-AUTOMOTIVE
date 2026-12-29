import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import type { Customer } from "./customers.ts";
import { query, secret, transaction } from "./db.ts";
import { FlowError } from "./refs.ts";

/*
 * Customers sign in with their mobile number and either a six-digit code sent to it by SMS,
 * or any reference we gave them for a request made with that number. No passwords.
 */

export const CODE_MINUTES = 10;
export const RESEND_SECONDS = 30;
const WRONG_TRIES = 5;
export const SESSION_DAYS = 60;

const codeHash = async (phone: string, code: string) => createHmac("sha256", await secret()).update(`code:${phone}:${code}`).digest("base64url");
const tokenHash = (token: string) => createHash("sha256").update(token).digest("base64url");

/** Makes a fresh code for this number, replacing any earlier one. Refused if one was sent moments ago. */
export async function issueCode(phone: string): Promise<string> {
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  await query("DELETE FROM sign_in_codes WHERE expires_at < now() - interval '1 day'");
  const made = await query(
    `INSERT INTO sign_in_codes (phone, code_hash, expires_at) VALUES ($1, $2, now() + make_interval(mins => $3))
     ON CONFLICT (phone) DO UPDATE SET code_hash=excluded.code_hash, expires_at=excluded.expires_at, tries=0, sent_at=now()
     WHERE sign_in_codes.sent_at < now() - make_interval(secs => $4) RETURNING phone`,
    [phone, await codeHash(phone, code), CODE_MINUTES, RESEND_SECONDS]);
  if (!made.length) throw new FlowError("We've just sent you a code. Please wait half a minute before asking for another.");
  return code;
}

/** Takes back a code that could not be sent, so the person can ask again straight away. */
export const withdrawCode = (phone: string) => query("DELETE FROM sign_in_codes WHERE phone=$1", [phone]);

/**
 * Checks a typed code. Right: the code is used up, and the customer is found or added.
 * Wrong: counted, and after five the code stops working.
 */
export async function redeemCode(phone: string, code: string): Promise<{ customerId: number } | { problem: string }> {
  const right = await codeHash(phone, code);
  return transaction(async (q) => {
    const [row] = await q<{ code_hash: string; tries: number; live: boolean }>(
      "SELECT code_hash, tries, expires_at > now() AS live FROM sign_in_codes WHERE phone=$1 FOR UPDATE", [phone]);
    if (!row || !row.live) return { problem: "That code has run out. Ask for a new one." };
    if (row.tries >= WRONG_TRIES) return { problem: "Too many wrong tries. Ask for a new code." };
    const [given, kept] = [Buffer.from(right), Buffer.from(row.code_hash)];
    if (given.length !== kept.length || !timingSafeEqual(given, kept)) {
      await q("UPDATE sign_in_codes SET tries = tries + 1 WHERE phone=$1", [phone]);
      const left = WRONG_TRIES - row.tries - 1;
      return { problem: left > 0 ? `That code isn't right. ${left === 1 ? "One more try" : `${left} more tries`}.` : "Too many wrong tries. Ask for a new code." };
    }
    await q("DELETE FROM sign_in_codes WHERE phone=$1", [phone]);
    // A number we haven't met before starts with no name; the account page asks for it.
    const [{ id }] = await q<{ id: number }>(
      `INSERT INTO customers (phone, name, last_sign_in) VALUES ($1, '', now())
       ON CONFLICT (phone) DO UPDATE SET last_sign_in = now() RETURNING id`, [phone]);
    return { customerId: id };
  });
}

/**
 * The free way in: a reference proves the number when the request was made with it, the same proof the Track page accepts.
 * Undefined when the reference doesn't exist or belongs to another number, so the two can't be told apart.
 */
export async function customerForReference(phone: string, ref: string): Promise<number | undefined> {
  const table = ref.startsWith("MXB") ? "service_bookings" : "enquiries";
  const [row] = await query<{ id: number }>(
    `UPDATE customers c SET last_sign_in = now() FROM ${table} r WHERE r.ref=$1 AND r.customer_id=c.id AND c.phone=$2 RETURNING c.id`, [ref, phone]);
  return row?.id;
}

/** The customer this Google account was linked to, if any. */
export const customerForGoogle = async (sub: string): Promise<number | undefined> =>
  (await query<{ id: number }>("UPDATE customers SET last_sign_in = now() WHERE google_sub=$1 RETURNING id", [sub]))[0]?.id;

/**
 * Links a Google account to the customer who has just proved their number, so Google alone signs them in next time.
 * A Google account belongs to one customer: linking it again moves it. Google's verified email fills an empty one.
 */
export const linkGoogle = (customerId: number, g: { sub: string; email: string }) => transaction(async (q) => {
  await q("UPDATE customers SET google_sub = NULL WHERE google_sub=$1 AND id <> $2", [g.sub, customerId]);
  await q("UPDATE customers SET google_sub=$2, email = coalesce(nullif(email, ''), $3) WHERE id=$1", [customerId, g.sub, g.email]);
});

/** Starts a session and returns the token for the cookie. Only its hash is stored. */
export async function openSession(customerId: number): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await query("DELETE FROM customer_sessions WHERE expires_at < now()");
  await query("INSERT INTO customer_sessions (token_hash, customer_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))", [tokenHash(token), customerId, SESSION_DAYS]);
  return token;
}
export const closeSession = (token: string) => query("DELETE FROM customer_sessions WHERE token_hash=$1", [tokenHash(token)]);

export const sessionCustomer = async (token: string): Promise<Customer | undefined> =>
  (await query<Customer>("SELECT c.* FROM customer_sessions s JOIN customers c ON c.id=s.customer_id WHERE s.token_hash=$1 AND s.expires_at > now()", [tokenHash(token)]))[0];

/** The customer has proved the number, so what they type here may replace what is on file. */
export const updateOwnDetails = (customerId: number, d: { name: string; email: string; whatsapp: boolean }) =>
  query("UPDATE customers SET name=$2, email=$3, whatsapp_opt_in=$4 WHERE id=$1", [customerId, d.name, d.email, d.whatsapp]);

/** True if this booking or enquiry was made with the customer's number. */
export async function ownsRef(customerId: number, ref: string) {
  const table = ref.startsWith("MXB") ? "service_bookings" : "enquiries";
  return (await query(`SELECT 1 FROM ${table} WHERE ref=$1 AND customer_id=$2`, [ref, customerId])).length > 0;
}
