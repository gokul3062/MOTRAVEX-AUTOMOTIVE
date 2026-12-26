/** Adds any starter service and any demo car that isn't listed yet. Safe to run again. */
import { readdirSync, readFileSync } from "node:fs";
import { cars, services } from "../demo/data.ts";
import { database } from "../lib/db.ts";
import type { MediaKind } from "../lib/options.ts";
import { allServices, createService } from "../lib/services.ts";
import { signUpload } from "../lib/uploads.ts";
import { addMedia, allVehicles, createVehicle } from "../lib/vehicles.ts";

const offered = new Set((await allServices()).map((s) => s.name));
const newServices = services.filter((s) => !offered.has(s.name));
for (const s of newServices) await createService(s);
if (newServices.length) console.log(`Added ${newServices.map((s) => s.name).join(", ")}.`);

type Job = { id: number; kind: MediaKind; file: string | Blob; position: number };
async function upload({ id, kind, file, position }: Job) {
  const { url, fields } = signUpload(`cars/${id}`, kind);
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  form.set("file", file);
  const res = await fetch(url, { method: "POST", body: form });
  const body = await res.json();
  if (!res.ok) throw new Error(`${typeof file === "string" ? file : "frame"}: ${body.error?.message}`);
  await addMedia(id, kind, body.public_id, position);
}

const key = (c: { make: string; model: string; variant: string }) => [c.make, c.model, c.variant].join();
const there = new Set((await allVehicles()).map(key));
const missing = cars.filter((c) => !there.has(key(c)));
if (!missing.length) {
  console.log("Every demo car is already listed.");
} else {
  const jobs: Job[] = [];
  const pexels = (n: number) => `https://images.pexels.com/photos/${n}/pexels-photo-${n}.jpeg?auto=compress&cs=tinysrgb&w=2400`;
  for (const { photos, ...car } of missing) {
    const id = await createVehicle({
      fuel: "Petrol", transmission: "Automatic", interior: "", engine: "", power_bhp: null, torque_nm: null, drivetrain: "", seats: null,
      owners: null, registered: "", state: "", insurance_until: null, emission: "", overview: "", condition: "", inspection: "", warranty: "", status: "available", published: true, featured: false, demo: true, ...car,
    });
    photos.exterior.forEach((n, position) => jobs.push({ id, kind: "exterior", file: pexels(n), position }));
    photos.interior?.forEach((n, position) => jobs.push({ id, kind: "interior", file: pexels(n), position }));
    if (photos.spin) {
      const frames = readdirSync("demo/spin").sort().map((f) => new Blob([readFileSync(`demo/spin/${f}`)], { type: "image/jpeg" }));
      frames.forEach((file, position) => jobs.push({ id, kind: "spin", file, position }));
      jobs.push({ id, kind: "exterior", file: frames[0], position: 0 });
      await addMedia(id, "model", "/models/concept.glb");
    }
  }
  const total = jobs.length;
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) await upload(job).catch((e) => console.error("Skipped", e.message));
  }));
  console.log(`Added ${missing.length} demo cars and ${total} photos.`);
}
await (await database()).close();
