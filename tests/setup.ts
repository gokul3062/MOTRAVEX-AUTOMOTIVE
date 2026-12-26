/** Import first. A throwaway database, unless TEST_DATABASE_URL names a Postgres that may be written to. */
import { after } from "node:test";

process.env.LOCAL_DB = "memory://";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "";
Object.assign(process.env, { NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: "demo", CLOUDINARY_API_KEY: "1", CLOUDINARY_API_SECRET: "test-secret" });
const { database } = await import("../lib/db.ts");
export const db = await database();
await db.migrate();
after(() => db.close());

let n = 0;
/** A different phone number each time, so tests don't share customers. */
export const someone = () => ({ name: "Test", phone: `+9198${String(Date.now() % 1e5).padStart(5, "0")}${String(n++).padStart(3, "0")}`, email: "", whatsapp: false });
