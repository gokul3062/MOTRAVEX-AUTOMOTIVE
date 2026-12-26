import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { query } from "./db.ts";
import { hashPassword, passwordMatches } from "./passwords.ts";

export type Staff = { id: number; username: string; name: string; role: "owner" | "staff"; active: boolean };

const COOKIE = "mx_staff";
const HOURS = 12;
const digest = (token: string) => createHash("sha256").update(token).digest("base64url");
// Checked when the username is unknown, so a wrong name takes as long as a wrong password.
const decoy = hashPassword(randomBytes(16).toString("hex"));

export async function signIn(username: string, password: string): Promise<boolean> {
  const [found] = await query<{ id: number; password_hash: string }>("SELECT id, password_hash FROM staff_users WHERE username=$1 AND active", [username.trim().toLowerCase()]);
  if (!(await passwordMatches(password, found?.password_hash ?? (await decoy))) || !found) return false;
  const token = randomBytes(32).toString("base64url");
  await query("DELETE FROM staff_sessions WHERE expires_at < now()");
  await query("INSERT INTO staff_sessions (token_hash, staff_id, expires_at) VALUES ($1,$2, now() + make_interval(hours => $3))", [digest(token), found.id, HOURS]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: HOURS * 3600 });
  return true;
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await query("DELETE FROM staff_sessions WHERE token_hash=$1", [digest(token)]);
  jar.delete(COOKIE);
}

export const currentStaff = cache(async (): Promise<Staff | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [s] = await query<Staff>(
    "SELECT s.id, s.username, s.name, s.role, s.active FROM staff_sessions t JOIN staff_users s ON s.id=t.staff_id WHERE t.token_hash=$1 AND t.expires_at > now() AND s.active", [digest(token)]);
  return s ?? null;
});

/** Call first in every staff page and every staff action; a layout alone does not protect either. */
export async function requireStaff(): Promise<Staff> {
  return (await currentStaff()) ?? redirect("/admin/login");
}
export async function requireOwner(): Promise<Staff> {
  const s = await requireStaff();
  return s.role === "owner" ? s : redirect("/admin");
}

export const listStaff = () => query<Staff>("SELECT id, username, name, role, active FROM staff_users ORDER BY active DESC, name");

/** Signs the person out everywhere, so an old password or a closed account stops working at once. */
export async function updateStaff(id: number, change: { password?: string; active?: boolean }) {
  if (change.password) await query("UPDATE staff_users SET password_hash=$2 WHERE id=$1", [id, await hashPassword(change.password)]);
  if (change.active !== undefined) await query("UPDATE staff_users SET active=$2 WHERE id=$1", [id, change.active]);
  await query("DELETE FROM staff_sessions WHERE staff_id=$1", [id]);
}
export const addStaff = async (s: { username: string; name: string; password: string; role: string }) =>
  (await query("INSERT INTO staff_users (username, name, password_hash, role) VALUES ($1,$2,$3,$4) ON CONFLICT (username) DO NOTHING RETURNING id",
    [s.username.toLowerCase(), s.name, await hashPassword(s.password), s.role])).length > 0;
