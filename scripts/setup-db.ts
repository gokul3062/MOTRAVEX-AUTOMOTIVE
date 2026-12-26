/** Brings the database up to date by running new files in /migrations. Safe to run again. */
import { database } from "../lib/db.ts";

// Neon's pooled address is for the site; schema changes should use a direct connection.
process.env.DATABASE_URL = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL?.replace("-pooler.", ".");
const db = await database();
const ran = await db.migrate();
console.log(ran.length ? `Ran ${ran.join(", ")}` : "The database is already up to date.");
await db.close();
