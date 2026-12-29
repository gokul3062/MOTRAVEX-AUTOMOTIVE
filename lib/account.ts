import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Customer } from "./customers.ts";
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

/** A request opens for the browser that made or unlocked it, and for the signed-in customer whose number it was made with. */
export async function mayOpen(ref: string) {
  if ((await myRefs()).includes(ref)) return true;
  const me = await currentCustomer();
  return !!me && (await ownsRef(me.id, ref));
}
