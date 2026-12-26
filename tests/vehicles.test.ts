import assert from "node:assert/strict";
import { test } from "node:test";
import { db } from "./setup.ts";
const V = await import("../lib/vehicles.ts");
const { createHash } = await import("node:crypto");
const { receiptIsGenuine, signUpload } = await import("../lib/uploads.ts");

const car = {
  make: "Testmake", model: "Coupé GT", variant: "S", year: 2022, km: 1000, price: 9000000, body: "Coupé", fuel: "Petrol", transmission: "Automatic",
  colour: "", interior: "", engine: "", power_bhp: null, torque_nm: null, drivetrain: "", seats: null, owners: null, registered: "", state: "TN", insurance_until: null, emission: "BS6",
  overview: "", condition: "", inspection: "", warranty: "", status: "available" as const, published: true, featured: false, demo: true,
};
const mine = (f = {}) => V.listVehicles({ make: "Testmake", ...f });

test("a car is saved, filtered and found by its link", async () => {
  const id = await V.createVehicle(car);
  assert.equal((await V.vehicleBySlug(`2022-testmake-coupe-gt-s-${id}`))?.id, id);
  assert.equal((await mine({ maxPrice: "9000000", minYear: "2022", maxKm: "1000", body: "Coupé", sort: "low" })).length, 1);
  assert.equal((await mine({ maxPrice: "8999999" })).length, 0);
  assert.equal((await mine({ body: "SUV,Coupé", state: "KA,TN" })).length, 1);
  for (const owners of ["1", "3"]) assert.equal((await mine({ owners })).length, 0, "an owner count that was never recorded is not a guess");
  // Nonsense in the address bar is ignored rather than breaking the page.
  assert.equal((await mine({ maxPrice: "1;DROP", sort: "constructor", minYear: "99999999999" })).length, 1);
  await V.deleteVehicle(id);
});

test("sold and unpublished cars leave the public site", async () => {
  const id = await V.createVehicle(car);
  const slug = (await V.vehicleById(id))!.slug;
  await V.setVehicle(id, "status", "reserved");
  assert.equal((await mine()).length, 1);
  await V.setVehicle(id, "status", "sold");
  assert.equal((await mine()).length, 0);
  assert.equal(await V.vehicleBySlug(slug), undefined);
  await V.updateVehicle(id, { ...car, published: false });
  assert.equal((await mine()).length, 0);
  await V.deleteVehicle(id);
});

test("media keeps its order, and the first exterior photo is the cover", async () => {
  const id = await V.createVehicle(car);
  for (const f of ["a", "b", "c"]) await V.addMedia(id, "exterior", `${id}/${f}`);
  await V.addMedia(id, "spin", `${id}/2`, 2);
  await V.addMedia(id, "spin", `${id}/1`, 1);
  assert.equal((await V.vehicleById(id))!.cover, `${id}/a`);
  const media = await V.vehicleMedia(id);
  assert.deepEqual(media.filter((m) => m.kind === "spin").map((m) => m.file), [`${id}/1`, `${id}/2`]);
  await V.putFirst(id, media.find((m) => m.file.endsWith("c"))!.id);
  assert.equal((await V.vehicleById(id))!.cover, `${id}/c`);
  await V.deleteVehicle(id);
  assert.deepEqual(await db.query("SELECT 1 FROM vehicle_media WHERE vehicle_id=$1", [id]), []);
});

test("only a genuine upload receipt for the same folder is accepted", () => {
  const { fields } = signUpload("cars/7");
  assert.ok(!JSON.stringify(fields).includes("test-secret"));
  const receipt = { public_id: fields.public_id, version: 1, signature: createHash("sha1").update(`public_id=${fields.public_id}&version=1test-secret`).digest("hex") };
  assert.ok(receiptIsGenuine("cars/7", receipt));
  assert.ok(!receiptIsGenuine("cars/8", receipt));
  assert.ok(!receiptIsGenuine("cars/7", { ...receipt, signature: "0".repeat(40) }));
});
