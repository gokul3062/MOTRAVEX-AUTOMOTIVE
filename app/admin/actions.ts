"use server";
import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { FormState } from "@/components/form";
import { assignBooking, bookingByRef, completeBooking, moveBooking, rescheduleBooking } from "@/lib/bookings";
import { business } from "@/lib/business";
import { customerById, logNotification, updateCustomer, updateCustomerVehicle } from "@/lib/customers";
import { today } from "@/lib/dates";
import { query } from "@/lib/db";
import { addNote, enquiryByRef, updateEnquiry } from "@/lib/enquiries";
import { BODIES, BOOKING_STATUSES, type BookingStatus, DRIVETRAINS, EMISSIONS, ENQUIRY_STATUSES, FUELS, MEDIA_KINDS, type MediaKind, NOTE_KINDS, STATES, TRANSMISSIONS, VEHICLE_STATUSES } from "@/lib/options";
import { sendMessage } from "@/lib/messages";
import { tellAboutBooking } from "@/lib/notices";
import { cleanRef, FlowError } from "@/lib/refs";
import { createService, deleteService, serviceById, updateService } from "@/lib/services";
import { addStaff, listStaff, requireOwner, requireStaff, signIn, signOut, updateStaff } from "@/lib/staff";
import { deleteMedia, deleteVehicleAndFiles, destroyFile, type Receipt, receiptIsGenuine, signUpload } from "@/lib/uploads";
import { FormReader } from "@/lib/validate";
import { addHistory, addMedia, createVehicle, putFirst, removeHistory, setVehicle, updateVehicle, vehicleById } from "@/lib/vehicles";
import { tooMany } from "@/lib/visitor";

/* Every action here can be called from outside the admin pages, so each one checks who is asking first. */

const BIG = 2 ** 31 - 1;
/** Public pages are kept ready-made; this makes them pick up a change at once. */
const publish = () => revalidatePath("/", "layout");
async function attempt(saved: string, work: () => Promise<unknown>): Promise<FormState> {
  try { await work(); } catch (e) {
    if (e instanceof FlowError) return { message: e.message };
    console.error(e);
    return { message: "That didn't save. Please try again." };
  }
  refresh();
  return { saved };
}

/* Signing in */

export async function logIn(_: FormState, form: FormData): Promise<FormState> {
  if (await tooMany("login", 10, 15)) return { message: "Too many tries. Please wait 15 minutes." };
  const f = new FormReader(form);
  if (!(await signIn(f.raw("username"), String(form.get("password") ?? "")))) return { message: "That username or password isn't right." };
  redirect("/admin");
}
export async function logOut() { await signOut(); redirect("/admin/login"); }

/* Cars */

export async function saveVehicle(id: number | null, _: FormState, form: FormData): Promise<FormState> {
  await requireStaff();
  const f = new FormReader(form);
  const v = {
    make: f.text("make", "Enter the make.", 40), model: f.text("model", "Enter the model.", 60), variant: f.optional("variant", 80),
    year: f.int("year", 1920, Number(today().slice(0, 4)) + 1, "Enter a year such as 2022."), km: f.int("km", 0, 2_000_000, "Enter the kilometres."),
    price: f.optionalInt("price", 1, BIG, "Enter the price in rupees, or leave blank."),
    body: f.oneOf("body", BODIES, "Choose one."), fuel: f.oneOf("fuel", FUELS, "Choose one."), transmission: f.oneOf("transmission", TRANSMISSIONS, "Choose one."),
    colour: f.optional("colour", 60), interior: f.optional("interior", 80), engine: f.optional("engine", 80),
    power_bhp: f.optionalInt("power_bhp", 1, 3000, "Enter a number."), torque_nm: f.optionalInt("torque_nm", 1, 5000, "Enter a number."),
    drivetrain: f.oneOf("drivetrain", DRIVETRAINS, "Choose one."), seats: f.optionalInt("seats", 1, 12, "Enter a number."),
    owners: f.optionalInt("owners", 0, 20, "Enter a number."), registered: f.optional("registered", 80),
    state: f.raw("state") ? f.oneOf("state", Object.keys(STATES), "Choose one.") : "", emission: f.raw("emission") ? f.oneOf("emission", EMISSIONS, "Choose one.") : "",
    insurance_until: f.raw("insurance_until") ? f.date("insurance_until", "Check this date.") : null,
    overview: f.optional("overview", 4000), condition: f.optional("condition", 4000), inspection: f.optional("inspection", 4000), warranty: f.optional("warranty", 2000),
    status: f.oneOf("status", VEHICLE_STATUSES, "Choose one."), published: f.checked("published"), featured: f.checked("featured"), demo: f.checked("demo"),
  };
  if (!f.ok) return { errors: f.errors };
  if (id === null) {
    const made = await createVehicle(v);
    publish();
    redirect(`/admin/vehicles/${made}?new`);
  }
  return attempt("Saved.", async () => { await updateVehicle(id, v); publish(); });
}

export async function quickVehicle(id: number, field: "status" | "published" | "featured", value: string | boolean) {
  await requireStaff();
  const allowed = field === "status" ? VEHICLE_STATUSES.includes(value as "sold") : (field === "published" || field === "featured") && typeof value === "boolean";
  if (!allowed) return;
  await setVehicle(id, field, value);
  publish();
}

export async function removeVehicle(id: number, _: FormState, _form: FormData): Promise<FormState> {
  await requireStaff();
  const result = await attempt("", () => deleteVehicleAndFiles(id));
  if (result.message) return result;
  publish();
  redirect("/admin/vehicles");
}

export async function signMedia(vehicleId: number, kind: MediaKind) {
  await requireStaff();
  return MEDIA_KINDS.includes(kind) && (await vehicleById(vehicleId)) ? signUpload(`cars/${vehicleId}`, kind) : { error: "That car no longer exists." };
}
export async function saveMedia(vehicleId: number, kind: MediaKind, receipts: Receipt[]) {
  await requireStaff();
  if (!MEDIA_KINDS.includes(kind)) return;
  for (const r of receipts.slice(0, 100)) if (receiptIsGenuine(`cars/${vehicleId}`, r)) await addMedia(vehicleId, kind, r.public_id);
  publish();
}
export async function dropMedia(vehicleId: number, ids: number[]) { await requireStaff(); await deleteMedia(vehicleId, ids); publish(); }
export async function firstMedia(vehicleId: number, id: number) { await requireStaff(); await putFirst(vehicleId, id); publish(); }

export async function saveHistory(vehicleId: number, _: FormState, form: FormData): Promise<FormState> {
  await requireStaff();
  const f = new FormReader(form);
  const h = { done_on: f.date("done_on", "Enter the date."), km: f.optionalInt("km", 0, 2_000_000, "Enter a number."), work: f.text("work", "Describe the work.", 1000) };
  if (!f.ok) return { errors: f.errors };
  return attempt("Added.", async () => { await addHistory(vehicleId, h); publish(); });
}
export async function dropHistory(vehicleId: number, id: number) { await requireStaff(); await removeHistory(vehicleId, id); publish(); }

/* Services */

export async function signServicePhoto() { await requireStaff(); return signUpload("services"); }

export async function saveService(id: number | null, _: FormState, form: FormData): Promise<FormState> {
  await requireStaff();
  const f = new FormReader(form);
  const before = id === null ? undefined : await serviceById(id);
  if (id !== null && !before) return { message: "That service no longer exists." };
  /** Blank means no photo, an unchanged value is kept, and anything else needs Cloudinary's receipt. */
  const photo = (name: "image" | "before_image" | "after_image") => {
    const raw = f.raw(name);
    if (!raw || raw === before?.[name]) return raw || null;
    try { const r: Receipt = JSON.parse(raw); if (receiptIsGenuine("services", r)) return r.public_id; } catch { /* handled below */ }
    f.errors[name] = "This photo didn't upload properly. Please add it again.";
    return null;
  };
  const s = {
    name: f.text("name", "Enter a name.", 60), summary: f.text("summary", "Enter one line.", 160), description: f.optional("description", 3000),
    includes: f.optional("includes", 2000).split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 30), duration: f.optional("duration", 60),
    price_from: f.optionalInt("price_from", 1, BIG, "Enter the price in rupees, or leave blank."), position: f.optionalInt("position", 0, 999, "Enter a number.") ?? 0, published: f.checked("published"), at_home: f.checked("at_home"),
    image: photo("image"), before_image: photo("before_image"), after_image: photo("after_image"),
  };
  if (!f.ok) return { errors: f.errors };
  if (id === null) { const made = await createService(s); publish(); redirect(`/admin/services/${made}`); }
  return attempt("Saved.", async () => {
    await updateService(id, s);
    publish();
    const old = [before!.image, before!.before_image, before!.after_image].filter((x) => x && ![s.image, s.before_image, s.after_image].includes(x));
    await Promise.all(old.map((x) => destroyFile(x!)));
  });
}
export async function removeService(id: number, _: FormState, _form: FormData): Promise<FormState> {
  await requireStaff();
  const s = await serviceById(id);
  const result = await attempt("", async () => { await deleteService(id); await Promise.all([s?.image, s?.before_image, s?.after_image].map((x) => x && destroyFile(x))); });
  if (result.message) return result;
  publish();
  redirect("/admin/services");
}

/* Enquiries and bookings */

const assignee = (f: FormReader) => f.optionalInt("assigned_to", 1, BIG, "Choose someone.");

export async function saveEnquiry(ref: string, seen: string, _: FormState, form: FormData): Promise<FormState> {
  const me = await requireStaff();
  const f = new FormReader(form);
  const to = { status: f.oneOf("status", ENQUIRY_STATUSES, "Choose one."), assignedTo: assignee(f) };
  if (!f.ok) return { errors: f.errors };
  return attempt("Updated.", () => updateEnquiry(ref, me.id, seen, to));
}
export async function saveNote(ref: string, _: FormState, form: FormData): Promise<FormState> {
  const me = await requireStaff();
  const f = new FormReader(form);
  const [kind, body] = [f.oneOf("kind", NOTE_KINDS, "Choose one."), f.text("body", "Write a note.", 2000)];
  if (!f.ok) return { errors: f.errors };
  const on = ref.startsWith("MXB") ? { bookingId: (await bookingByRef(ref))?.id } : { enquiryId: (await enquiryByRef(ref))?.id };
  if (!on.bookingId && !on.enquiryId) return { message: "That record no longer exists." };
  return attempt("Note added.", () => addNote(query, on, me.id, kind, body));
}
export async function stepBooking(ref: string, seen: BookingStatus, to: BookingStatus, _: FormState, _form: FormData): Promise<FormState> {
  const me = await requireStaff();
  if (!BOOKING_STATUSES.includes(to)) return {};
  return attempt("Updated.", async () => { await moveBooking(ref, me.id, seen, to); after(() => tellAboutBooking(ref)); });
}
export async function finishBooking(ref: string, _: FormState, form: FormData): Promise<FormState> {
  const me = await requireStaff();
  const f = new FormReader(form);
  const w = {
    done_on: f.date("done_on", "Enter the date."), km: f.optionalInt("km", 0, 2_000_000, "Enter a number."), work: f.text("work", "Describe the work.", 2000), amount: f.optionalInt("amount", 0, BIG, "Enter a number."),
    next_service_on: f.raw("next_service_on") ? f.date("next_service_on", "Check this date.") : null, next_service_km: f.optionalInt("next_service_km", 0, 2_000_000, "Enter a number."),
  };
  if (!f.ok) return { errors: f.errors };
  return attempt("Completed and added to the car's record.", async () => { await completeBooking(ref, me.id, w); after(() => tellAboutBooking(ref)); });
}
export async function shiftBooking(ref: string, _: FormState, form: FormData): Promise<FormState> {
  const me = await requireStaff();
  const f = new FormReader(form);
  const [date, slot] = [f.date("date", "Pick a day."), f.oneOf("slot", business.slots, "Pick a time.")];
  if (!f.ok) return { errors: f.errors };
  return attempt("Moved. Let the customer know.", async () => { await rescheduleBooking(ref, me.id, date, slot); after(() => tellAboutBooking(ref, true)); });
}
export async function giveBooking(ref: string, _: FormState, form: FormData): Promise<FormState> {
  await requireStaff();
  const f = new FormReader(form);
  const to = assignee(f);
  if (!f.ok) return { errors: f.errors };
  return attempt("Updated.", () => assignBooking(ref, to));
}

/* Email */

/** `about` is the reference of the request it concerns, if any. */
export async function writeMail(about: string, _: FormState, form: FormData): Promise<FormState> {
  const me = await requireStaff();
  const f = new FormReader(form);
  const [to, subject, body] = [f.email("to"), f.text("subject", "Enter a subject.", 200), f.text("body", "Write a message.", 10000)];
  if (!to) f.errors.to = "Enter an email address.";
  if (!f.ok) return { errors: f.errors };
  const ref = cleanRef(about);
  const on = !ref ? {} : ref.kind === "B" ? { bookingId: (await bookingByRef(ref.ref))?.id } : { enquiryId: (await enquiryByRef(ref.ref))?.id };
  return attempt("Sent.", () => sendMessage({ to, subject, body, staffId: me.id, ...on }));
}

/* Customers */

export async function saveCustomer(id: number, _: FormState, form: FormData): Promise<FormState> {
  await requireStaff();
  const f = new FormReader(form);
  const c = { name: f.text("name", "Enter a name.", 80), email: f.email(), whatsapp_opt_in: f.checked("whatsapp"), notes: f.optional("notes", 2000) };
  if (!f.ok) return { errors: f.errors };
  return attempt("Saved.", () => updateCustomer(id, c));
}
export async function saveCustomerCar(customerId: number, id: number, _: FormState, form: FormData): Promise<FormState> {
  await requireStaff();
  const f = new FormReader(form);
  const v = {
    make: f.text("make", "Enter the brand.", 40), model: f.text("model", "Enter the model.", 60), year: f.optionalInt("year", 1920, 2100, "Enter a year."), registration: f.optional("registration", 20),
    km: f.optionalInt("km", 0, 2_000_000, "Enter a number."), next_service_on: f.raw("next_service_on") ? f.date("next_service_on", "Check this date.") : null, next_service_km: f.optionalInt("next_service_km", 0, 2_000_000, "Enter a number."),
  };
  if (!f.ok) return { errors: f.errors };
  return attempt("Saved.", () => updateCustomerVehicle(customerId, id, v));
}
/** Records that a reminder went out. The message itself is sent from WhatsApp by the person pressing the button. */
export async function reminderSent(customerId: number, vehicleId: number, body: string) {
  const me = await requireStaff();
  if ((await customerById(customerId))?.whatsapp_opt_in) await logNotification({ customerId, vehicleId, body: body.slice(0, 1000), staffId: me.id });
  refresh();
}

/* Staff accounts, owner only */

export async function newStaff(_: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const f = new FormReader(form);
  const s = { username: f.text("username", "Enter a username.", 30).toLowerCase(), name: f.text("name", "Enter their name.", 60), password: String(form.get("password") ?? ""), role: f.oneOf("role", ["staff", "owner"], "Choose one.") };
  if (!f.errors.username && !/^[a-z0-9._-]{3,30}$/.test(s.username)) f.errors.username = "Use 3 or more letters, numbers, dots or dashes.";
  if (s.password.length < 12) f.errors.password = "Use 12 or more characters.";
  if (!f.ok) return { errors: f.errors };
  return attempt("Account added.", async () => { if (!(await addStaff(s))) throw new FlowError("That username is taken."); });
}
export async function changeStaff(id: number, _: FormState, form: FormData): Promise<FormState> {
  const me = await requireOwner();
  const password = String(form.get("password") ?? "");
  if (password) {
    if (password.length < 12) return { errors: { password: "Use 12 or more characters." } };
    if (id === me.id) { await updateStaff(id, { password }); redirect("/admin/login"); }
    return attempt("Password changed. They'll need to sign in again.", () => updateStaff(id, { password }));
  }
  if (id === me.id) return { message: "You can't close your own account." };
  const them = (await listStaff()).find((s) => s.id === id);
  if (!them) return { message: "That account no longer exists." };
  return attempt(them.active ? "Account closed." : "Account opened.", () => updateStaff(id, { active: !them.active }));
}
