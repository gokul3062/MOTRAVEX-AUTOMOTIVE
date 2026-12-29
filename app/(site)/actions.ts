"use server";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { FormState } from "@/components/form";
import { bookingByRef, cancelBooking, createBooking } from "@/lib/bookings";
import { business } from "@/lib/business";
import type { Contact } from "@/lib/customers";
import { today } from "@/lib/dates";
import { createEnquiry, enquiryByRef } from "@/lib/enquiries";
import { newRequest, tellAboutBooking } from "@/lib/notices";
import { BUDGETS, CONDITIONS, FUELS, PARKING } from "@/lib/options";
import { shortRupees } from "@/lib/format";
import { cleanRef, FlowError } from "@/lib/refs";
import { receiptIsGenuine, signUpload } from "@/lib/uploads";
import { FormReader } from "@/lib/validate";
import { vehicleBySlug, vehicleName } from "@/lib/vehicles";
import { mayOpen } from "@/lib/account";
import { tooMany, unlock } from "@/lib/visitor";

const thisYear = () => Number(today().slice(0, 4));
const contact = (f: FormReader): Contact => ({ name: f.text("name", "Enter your name.", 80), phone: f.phone(), email: f.email(), whatsapp: f.checked("whatsapp") });
const chosenSlot = (f: FormReader) => ({ date: f.date("date", "Pick a day."), slot: f.oneOf("slot", business.slots, "Pick a time.") });
const messageFor = (e: unknown) => {
  if (e instanceof FlowError) return e.message;
  console.error(e);
  return "Something went wrong on our side and nothing was sent. Please try again.";
};

/** Saves the request, lets this browser follow it, then shows the confirmation. */
async function submit(f: FormReader, save: () => Promise<string>): Promise<FormState> {
  if (!f.ok) return { errors: f.errors };
  if (f.raw("website")) return { message: "This couldn't be sent. Please try again." };
  let ref: string;
  try {
    if (await tooMany("request", 12, 60)) return { message: "That's a lot of requests in a short time. Please try again in an hour." };
    ref = await save();
    await unlock(ref);
  } catch (e) { return { message: messageFor(e) }; }
  after(() => newRequest(ref));
  redirect(`/track/${ref}?sent`);
}

export async function enquireAboutCar(slug: string, _: FormState, form: FormData): Promise<FormState> {
  const car = await vehicleBySlug(slug);
  if (!car) return { message: "This car has just left the site. Please contact us about something similar." };
  const f = new FormReader(form);
  const viewing = f.raw("mode") === "viewing";
  if (viewing && car.status !== "available") return { message: "This car is reserved, so viewings are on hold. You can still send a question." };
  const when = viewing ? chosenSlot(f) : {};
  const e = { type: viewing ? "viewing" as const : "vehicle" as const, contact: contact(f), message: viewing ? f.optional("message", 2000) : f.text("message", "Tell us what you'd like to know.", 2000) };
  return submit(f, () => createEnquiry({ ...e, ...when, vehicleId: car.id, subject: `${car.year} ${vehicleName(car)} ${car.variant}`.trim() }));
}

export async function contactUs(_: FormState, form: FormData): Promise<FormState> {
  const f = new FormReader(form);
  const e = { contact: contact(f), message: f.text("message", "Write your message.", 2000), subject: f.optional("subject") || "General question" };
  return submit(f, () => createEnquiry({ type: "general", ...e }));
}

/** Kept as a general enquiry, with the wishes written out so staff can read them at a glance. */
export async function findMeACar(_: FormState, form: FormData): Promise<FormState> {
  const f = new FormReader(form);
  const [make, model, message] = [f.text("make", "Enter a brand, or write Any.", 40), f.optional("model", 60), f.optional("message", 2000)];
  const year = f.optionalInt("year", 1920, thisYear() + 1, "Enter a year such as 2020, or leave it blank.");
  const budget = BUDGETS.find((n) => String(n) === f.raw("budget"));
  const fuel = FUELS.find((x) => x === f.raw("fuel"));
  const wishes = [budget && `Budget up to ${shortRupees(budget)}`, year && `${year} or newer`, fuel].filter(Boolean).join(", ");
  const e = { contact: contact(f), subject: `Looking for: ${make} ${model}`.trim(), message: [wishes, message].filter(Boolean).join("\n\n"), details: { make, model, year, budget, fuel } };
  return submit(f, () => createEnquiry({ type: "general", ...e }));
}

export async function bookService(_: FormState, form: FormData): Promise<FormState> {
  const f = new FormReader(form);
  const home = f.raw("place") === "home";
  const visit = home ? { address: f.text("address", "Enter the address where the car is.", 300), pincode: f.text("pincode", "Enter the PIN code.", 6), parking: f.oneOf("parking", PARKING, "Choose the closest match."), pin: f.pin() } : undefined;
  if (visit?.pincode && !/^[1-9]\d{5}$/.test(visit.pincode)) f.errors.pincode = "A PIN code has six digits.";
  const b = {
    visit,
    serviceId: f.int("service", 1, 2 ** 31 - 1, "Choose a service."),
    vehicle: {
      make: f.text("make", "Enter the brand.", 40), model: f.text("model", "Enter the model.", 60),
      year: f.optionalInt("year", 1920, thisYear() + 1, "Enter a year such as 2021, or leave it blank."),
      registration: f.optional("registration", 20), km: f.optionalInt("km", 0, 2_000_000, "Enter the kilometres as a number, or leave it blank."),
    },
    message: f.optional("message", 2000), ...chosenSlot(f), contact: contact(f),
  };
  return submit(f, () => createBooking(b));
}

export async function sellCar(_: FormState, form: FormData): Promise<FormState> {
  const f = new FormReader(form);
  const car = {
    make: f.text("make", "Enter the brand.", 40), model: f.text("model", "Enter the model.", 60),
    year: f.int("year", 1920, thisYear() + 1, "Enter the year, such as 2021."), km: f.int("km", 0, 2_000_000, "Enter the kilometres as a number."),
    condition: f.oneOf("condition", CONDITIONS, "Choose the closest match."),
  };
  const message = f.optional("message", 2000);
  let photos: string[] = [];
  try {
    const receipts: unknown = JSON.parse(f.raw("photos") || "[]");
    if (Array.isArray(receipts)) photos = receipts.slice(0, 12).filter((r) => r && receiptIsGenuine("sell", r)).map((r) => r.public_id);
  } catch { /* Unreadable: carry on without photos. */ }
  const who = contact(f);
  return submit(f, () => createEnquiry({ type: "sell", contact: who, subject: `${car.year} ${car.make} ${car.model}`, message, details: { ...car, photos } }));
}

export async function signSellPhoto() {
  if (await tooMany("photo", 40, 60)) return { error: "Too many photos in a short time. Please try again later." };
  return signUpload("sell");
}

export async function findRequest(_: FormState, form: FormData): Promise<FormState> {
  const f = new FormReader(form);
  const phone = f.phone();
  const id = cleanRef(f.raw("ref"));
  if (!id) f.errors.ref = "Enter the reference we gave you, such as MXB-7K2P9Q.";
  if (!f.ok || !id) return { errors: f.errors };
  if (await tooMany("find", 10, 15)) return { message: "Too many tries. Please wait 15 minutes." };
  const found = id.kind === "B" ? await bookingByRef(id.ref) : await enquiryByRef(id.ref);
  // The same answer either way, so nobody can learn which references exist.
  if (found?.phone !== phone) return { message: "We can't find a request with that reference and number." };
  await unlock(id.ref);
  redirect(`/track/${id.ref}`);
}

export async function cancelMyBooking(ref: string, _prev: FormState, _form: FormData): Promise<FormState> {
  if (!(await mayOpen(ref))) return { message: "Please look up your booking again first." };
  try { await cancelBooking(ref); } catch (e) { return { message: messageFor(e) }; }
  after(() => tellAboutBooking(ref));
  refresh();
  return { saved: "Your booking is cancelled." };
}
