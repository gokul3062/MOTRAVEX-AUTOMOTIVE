import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Customer } from "./customers.ts";
import { secret } from "./db.ts";
import type { GoogleIdentity } from "./google.ts";
import { closeSession, openSession, ownsRef, SESSION_DAYS, sessionCustomer } from "./sign-in.ts";
import { myRefs } from "./visitor.ts";

const COOKIE = "mx_customer";

export const currentCustomer = cache(async (): Promise<Customer | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  return (token && (await sessionCustomer(token))) || null;
});

export async function startSession(customerId: number) {
  (await cookies()).set(COOKIE, await openSession(customerId), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_DAYS * 86400,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await closeSession(token);
  jar.delete(COOKIE);
}

/*
 * Someone Google has vouched for, while they prove their mobile number for the first time.
 * Signed, so it can't be made up, and kept for ten minutes on the account page only.
 */
const GOOGLE = "mx_google";
const seal = async (value: string) => createHmac("sha256", await secret()).update(`google:${value}`).digest("base64url");
export async function holdGoogle(g: GoogleIdentity) {
  const value = Buffer.from(JSON.stringify(g)).toString("base64url");
  (await cookies()).set(GOOGLE, `${value}.${await seal(value)}`, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/account", maxAge: 600 });
}
export async function heldGoogle(): Promise<GoogleIdentity | null> {
  const [value, mark] = (await cookies()).get(GOOGLE)?.value.split(".") ?? [];
  if (!value || !mark) return null;
  const [a, b] = [Buffer.from(mark), Buffer.from(await seal(value))];
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try { return JSON.parse(Buffer.from(value, "base64url").toString()); } catch { return null; }
}
export const dropGoogle = async () => (await cookies()).delete({ name: GOOGLE, path: "/account" });

/** A request opens for the browser that made or unlocked it, and for the signed-in customer whose number it was made with. */
export async function mayOpen(ref: string) {
  if ((await myRefs()).includes(ref)) return true;
  const me = await currentCustomer();
  return !!me && (await ownsRef(me.id, ref));
}
