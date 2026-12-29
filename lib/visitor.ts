import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { today } from "./dates.ts";
import { query, secret } from "./db.ts";

const sign = async (value: string) => createHmac("sha256", await secret()).update(value).digest("base64url");

/* A signed cookie lists the references this browser created or unlocked, so a customer can come back to them. */
const TRACK = "mx_track";
export async function myRefs(): Promise<string[]> {
  const [value, mark] = (await cookies()).get(TRACK)?.value.split("~") ?? [];
  if (!value || !mark) return [];
  const [a, b] = [Buffer.from(mark), Buffer.from(await sign(value))];
  return a.length === b.length && timingSafeEqual(a, b) ? value.split(".") : [];
}
export async function unlock(ref: string) {
  const value = [ref, ...(await myRefs()).filter((r) => r !== ref)].slice(0, 20).join(".");
  (await cookies()).set(TRACK, `${value}~${await sign(value)}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 180,
  });
}

const address = async () => (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "direct";

/** Tells one visitor from another for a day. The mark can't be turned back into an address, and changes at midnight. */
export const visitorOfTheDay = async (agent: string) => (await sign(`visit:${today()}:${await address()}:${agent}`)).slice(0, 22);

/** A brake on guessing and spam, per internet address unless `key` names something else. Counted in the database because the site may run as several copies at once. */
export async function tooMany(action: string, limit: number, minutes: number, key?: string) {
  const who = await sign(`${action}:${key ?? await address()}`);
  await query("DELETE FROM attempts WHERE at < now() - interval '1 day'");
  await query("INSERT INTO attempts (who) VALUES ($1)", [who]);
  const [{ n }] = await query<{ n: number }>("SELECT count(*)::int AS n FROM attempts WHERE who=$1 AND at > now() - make_interval(mins => $2)", [who, minutes]);
  return n > limit;
}
