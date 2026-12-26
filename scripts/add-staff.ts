/**
 * Creates the first owner account, using ADMIN_PASSWORD from .env.local. Later accounts are added in /admin/staff.
 *   npm run staff:owner -- <username> "<Full name>"
 * Run it again with the same username to reset a forgotten password.
 */
import { database } from "../lib/db.ts";
import { hashPassword } from "../lib/passwords.ts";

const [username = "owner", name = "Owner"] = process.argv.slice(2);
const password = process.env.ADMIN_PASSWORD ?? "";
if (password.length < 12) throw new Error("Set ADMIN_PASSWORD in .env.local first (12 or more characters).");
const db = await database();
const [{ id }] = await db.query<{ id: number }>(
  `INSERT INTO staff_users (username, name, password_hash, role) VALUES ($1,$2,$3,'owner')
   ON CONFLICT (username) DO UPDATE SET password_hash=excluded.password_hash, active=true RETURNING id`,
  [username.toLowerCase(), name, await hashPassword(password)],
);
await db.query("DELETE FROM staff_sessions WHERE staff_id=$1", [id]);
console.log(`Owner account "${username.toLowerCase()}" is ready. Sign in at /admin with your ADMIN_PASSWORD.`);
await db.close();
