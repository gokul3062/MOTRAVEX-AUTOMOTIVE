import assert from "node:assert/strict";
import { test } from "node:test";
import { db, someone } from "./setup.ts";
const B = await import("../lib/bookings.ts");
const C = await import("../lib/customers.ts");
const E = await import("../lib/enquiries.ts");
const { business } = await import("../lib/business.ts");
const { openDays } = await import("../lib/dates.ts");
const { freeSlots } = await import("../lib/slots.ts");
const { hashPassword } = await import("../lib/passwords.ts");
const { createService } = await import("../lib/services.ts");

const serviceId = await createService({ name: "Test service", summary: "", description: "", includes: [], duration: "", price_from: null, image: null, before_image: null, after_image: null, position: 0, published: true, at_home: true });
const [{ id: staff }] = await db.query<{ id: number }>("INSERT INTO staff_users (username,name,password_hash) VALUES ($1,'Asha',$2) RETURNING id", [`t${Date.now()}`, await hashPassword("x")]);
const days = openDays();
const vehicle = { make: "Audi", model: "A6", year: 2020, registration: "TN 09 AB 1234", km: 40000 };
const book = (o: Partial<Parameters<typeof B.createBooking>[0]> = {}) =>
  B.createBooking({ contact: someone(), serviceId, vehicle, date: days[0], slot: business.slots[0], message: "", ...o });

test("a booking starts pending, and is only complete once the work is recorded", async () => {
  const ref = await book({ date: days[1] });
  const b = (await B.bookingByRef(ref))!;
  assert.equal(b.status, "pending");
  await assert.rejects(B.moveBooking(ref, staff, "pending", "completed"));
  await B.moveBooking(ref, staff, "pending", "confirmed");
  await B.completeBooking(ref, staff, { done_on: "2026-01-10", km: 41000, work: "Oil service", amount: 18000, next_service_on: "2026-01-20", next_service_km: 51000 });
  const [entry] = await C.customerVehicleHistory(b.customer_vehicle_id);
  assert.deepEqual([entry.done_on, entry.work, entry.km], ["2026-01-10", "Oil service", 41000]);
  const [car] = await C.customerVehicles(b.customer_id);
  assert.deepEqual([car.km, car.next_service_on], [41000, "2026-01-20"]);
  await assert.rejects(B.cancelBooking(ref), /can't be cancelled/);
});

test("the workshop fills up when everyone books at once, and cancelling frees the place", async () => {
  const tries = await Promise.allSettled(Array.from({ length: 10 }, () => book()));
  const refs = tries.flatMap((t) => (t.status === "fulfilled" ? [t.value] : []));
  assert.equal(refs.length, business.workshopCapacity);
  assert.ok(!(await freeSlots("service", days[0])).includes(business.slots[0]));
  await B.cancelBooking(refs[0]);
  await book();
  await assert.rejects(B.moveBooking(refs[0], staff, "cancelled", "pending"), /taken/);
});

test("moving a booking needs a free place", async () => {
  const ref = await book({ date: days[2] });
  await assert.rejects(B.rescheduleBooking(ref, staff, "2020-01-01", business.slots[0]), /taken/);
  await B.rescheduleBooking(ref, staff, days[3], business.slots[1]);
  assert.equal((await B.bookingByRef(ref))!.date, days[3]);
});

test("one viewing at a time per car, but other cars stay free", async () => {
  const add = async () => (await db.query<{ id: number }>("INSERT INTO vehicles (slug,make,model,year,km,body,fuel,transmission) VALUES (gen_random_uuid()::text,'A','B',2020,1,'Sedan','Petrol','Automatic') RETURNING id"))[0].id;
  const [one, two] = [await add(), await add()];
  const view = (vehicleId: number) => E.createEnquiry({ type: "viewing", contact: someone(), subject: "Viewing", vehicleId, date: days[0], slot: business.slots[0] });
  const ref = await view(one);
  await assert.rejects(view(one), /taken/);
  await view(two);
  await db.query("DELETE FROM vehicles WHERE id=$1", [one]);
  assert.equal((await E.enquiryByRef(ref))!.subject, "Viewing", "the enquiry outlives the car");
});

test("a repeat customer is recognised, and strangers can't rewrite their record", async () => {
  const me = { ...someone(), name: "Real Name", email: "real@example.com" };
  const first = (await B.bookingByRef(await book({ contact: me, date: days[4] })))!;
  const again = (await B.bookingByRef(await book({ contact: { ...me, name: "Someone Else", email: "x@example.com" }, date: days[4], vehicle: { ...vehicle, registration: "tn09ab1234" } })))!;
  assert.equal(again.customer_id, first.customer_id);
  assert.equal(again.customer_vehicle_id, first.customer_vehicle_id);
  assert.equal(again.contact_name, "Someone Else");
  const c = (await C.customerById(first.customer_id))!;
  assert.deepEqual([c.name, c.email], ["Real Name", "real@example.com"]);
});

test("two people can't overwrite each other's update, and every change is logged", async () => {
  const ref = await E.createEnquiry({ type: "general", contact: someone(), subject: "Hello" });
  await E.updateEnquiry(ref, staff, "new", { status: "contacted", assignedTo: staff });
  await assert.rejects(E.updateEnquiry(ref, staff, "new", { status: "closed", assignedTo: null }), /Someone else/);
  const notes = await E.notesFor({ enquiryId: (await E.enquiryByRef(ref))!.id });
  assert.deepEqual(notes.map((n) => n.body), ["Assigned to Asha", "New → Contacted"]);
});

test("reminders go only to customers who agreed to them", async () => {
  const due = async (whatsapp: boolean) => {
    const contact = { ...someone(), whatsapp };
    const ref = await book({ contact, date: days[5], slot: business.slots[whatsapp ? 0 : 1] });
    await B.moveBooking(ref, staff, "pending", "confirmed");
    await B.completeBooking(ref, staff, { done_on: "2025-01-10", km: null, work: "Service", amount: null, next_service_on: "2026-01-10", next_service_km: null });
    return (await C.dueReminders()).some((r) => r.phone === contact.phone);
  };
  assert.equal(await due(true), true);
  assert.equal(await due(false), false);
});

test("a home visit has its own places, needs an address and a service that travels", async () => {
  const visit = { address: "12 Example Street", pincode: "600001", parking: "Street" };
  const ref = await book({ date: days[6], visit });
  assert.equal((await B.bookingByRef(ref))!.address, visit.address);
  await assert.rejects(book({ date: days[6], visit }), /taken/);
  await book({ date: days[6] });
  await db.query("UPDATE services SET at_home=false WHERE id=$1", [serviceId]);
  await assert.rejects(book({ date: days[7], visit }), /needs the workshop/);
  await db.query("UPDATE services SET at_home=true WHERE id=$1", [serviceId]);
});

test("a shared location is kept with a home visit, and nonsense is ignored", async () => {
  const { FormReader } = await import("../lib/validate.ts");
  const form = (lat: string, lng: string) => { const f = new FormData(); f.set("lat", lat); f.set("lng", lng); return new FormReader(f).pin(); };
  assert.deepEqual(form("13.0003456", "80.2671234"), { lat: 13.00035, lng: 80.26712 });
  for (const [lat, lng] of [["", ""], ["13", ""], ["91", "80"], ["13", "abc"], ["1e3", "80"]]) assert.equal(form(lat, lng), undefined);
  const ref = await book({ date: days[9], visit: { address: "4 Beach Road", pincode: "600090", parking: "Street", pin: { lat: 13.00035, lng: 80.26712 } } });
  const b = (await B.bookingByRef(ref))!;
  assert.deepEqual([b.pin_lat, b.pin_lng], [13.00035, 80.26712]);
});

test("the analytics report adds up", async () => {
  const { report } = await import("../lib/analytics.ts");
  const { today } = await import("../lib/dates.ts");
  const before = (await report(7)).now;
  for (const [visitor, path] of [["a", "/"], ["a", "/cars"], ["b", "/"]]) await db.query("INSERT INTO page_views (day, visitor, path) VALUES ($1,$2,$3)", [today(), visitor, path]);
  await book({ date: days[8] });
  const r = await report(7);
  assert.deepEqual([r.now.visitors - before.visitors, r.now.views - before.views, r.now.bookings - before.bookings], [2, 3, 1]);
  assert.equal(r.daily.length, 7);
  assert.equal(r.daily.at(-1)!.visitors, r.now.visitors);
});
