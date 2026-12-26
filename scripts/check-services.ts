/** Proves the hosted database and photo storage work, end to end. Leaves nothing behind. */
import { database } from "../lib/db.ts";
import { photoUrl } from "../lib/media-url.ts";
import { destroyFile, signUpload } from "../lib/uploads.ts";

async function check(name: string, work: () => Promise<string>) {
  try {
    console.log(`OK    ${name}: ${await work()}`);
  } catch (e) {
    process.exitCode = 1;
    const { message, code } = e as Error & { code?: string };
    console.log(`FAIL  ${name}: ${message || code}`);
  }
}

await check("Database", async () => {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is empty in .env.local.");
  const db = await database();
  try {
    const started = Date.now();
    const [row] = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM vehicles");
    return `connected in ${Date.now() - started} ms, ${row.n} cars`;
  } finally {
    await db.close();
  }
});

await check("Photos", async () => {
  const { url, fields } = signUpload("check");
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  form.set("file", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==");
  const res = await fetch(url, { method: "POST", body: form });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error?.message ?? `upload failed (${res.status})`);
  try {
    const seen = await fetch(photoUrl(body.public_id, 480));
    if (!seen.ok) throw new Error(`uploaded, but could not be viewed (${seen.status})`);
    return "uploaded, viewed and deleted a test image";
  } finally {
    await destroyFile(body.public_id);
  }
});
