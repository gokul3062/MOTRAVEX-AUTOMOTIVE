import { bookingByRef } from "./bookings.ts";
import { siteUrl } from "./business.ts";
import { enquiryByRef } from "./enquiries.ts";
import { clock, day } from "./format.ts";
import { deliver, mailReady } from "./mail.ts";
import { sendMessage } from "./messages.ts";
import { enquiryTypeLabel } from "./options.ts";

const close = (ref: string) => `\n\nYour reference is ${ref}. Follow it here with your mobile number: ${siteUrl}/track\n\nMOTRAVEX AUTOMOTIVE`;
/** An email that fails must never undo or hold up the work it reports. */
const quietly = (work: () => Promise<unknown>) => work().catch((e) => console.error("Notice not sent:", e instanceof Error ? e.message : e));

/** Tells the customer where their booking stands. Does nothing without email set up or an address. */
export const tellAboutBooking = (ref: string, moved = false) => quietly(async () => {
  if (!mailReady()) return;
  const b = await bookingByRef(ref);
  if (!b?.contact_email) return;
  const [when, car, home] = [`${day(b.date)}, ${clock(b.slot)}`, `${b.make} ${b.model}`, b.place === "home"];
  const said = moved ? `Your booking has moved. The new time is ${when}.` : {
    pending: `We have your request for ${b.service_name.toLowerCase()} on your ${car}, ${when}. We'll contact you to confirm it${home ? " and to agree the cost of the visit" : ""}.`,
    confirmed: home ? `It's confirmed. We'll come to your ${car} on ${when}, at ${b.address}, ${b.pincode}.` : `It's confirmed. We'll see you and your ${car} on ${when}.`,
    in_progress: home ? `Our technician has set out for your ${car}.` : `Your ${car} is with us and work has started.`,
    completed: `The work on your ${car} is finished and has been added to its record.`,
    rejected: `We can't take your ${car} on ${when}. Reply with another day that suits you and we'll look at it.`,
    cancelled: `Your booking for ${when} is cancelled.`,
  }[b.status];
  await sendMessage({ to: b.contact_email, subject: `${b.service_name} [${b.ref}]`, body: `Hello ${b.contact_name},\n\n${said}${close(b.ref)}`, staffId: null, bookingId: b.id });
});

/** Confirms a new request to the customer, and alerts the team if MAIL_ALERTS is set. */
export const newRequest = (ref: string) => quietly(async () => {
  if (!mailReady()) return;
  const booking = ref.startsWith("MXB");
  const r = booking ? await bookingByRef(ref) : await enquiryByRef(ref);
  if (!r) return;
  const title = "service_name" in r ? `${r.service_name}, ${r.make} ${r.model}` : `${enquiryTypeLabel[r.type]}: ${r.subject}`;
  const alerts = (process.env.MAIL_ALERTS ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  await Promise.all([
    booking ? tellAboutBooking(ref) : r.contact_email && "subject" in r && quietly(() => sendMessage({ to: r.contact_email, subject: `${r.subject} [${ref}]`, body: `Hello ${r.contact_name},\n\nWe have your message and we'll reply soon.${close(ref)}`, staffId: null, enquiryId: r.id })),
    ...alerts.map((to) => quietly(() => deliver({ to, subject: `New: ${title} [${ref}]`, text: `${title}\nFrom ${r.contact_name}, ${r.phone}\n${r.date && r.slot ? `For ${day(r.date)}, ${clock(r.slot)}\n` : ""}\n${r.message}\n\n${siteUrl}/admin/${booking ? "bookings" : "enquiries"}/${ref}` }))),
  ]);
});
