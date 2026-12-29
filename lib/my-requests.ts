import "server-only";
import { type Booking, bookingByRef, listBookings } from "./bookings.ts";
import { type Enquiry, enquiryByRef, listEnquiries } from "./enquiries.ts";
import { clock, day } from "./format.ts";
import { bookingLabel, enquiryPublicLabel, enquiryTypeLabel } from "./options.ts";
import { myRefs } from "./visitor.ts";

export type RequestSummary = { ref: string; title: string; about: string; status: string; when: string; open: boolean };

const ofBooking = (b: Booking): RequestSummary => ({
  ref: b.ref, title: b.service_name, about: `${b.make} ${b.model}`, status: bookingLabel(b), when: `${day(b.date)}, ${clock(b.slot)}`,
  open: ["pending", "confirmed", "in_progress"].includes(b.status),
});
const ofEnquiry = (e: Enquiry): RequestSummary => ({
  ref: e.ref, title: enquiryTypeLabel[e.type], about: e.subject, status: enquiryPublicLabel[e.status],
  when: e.date && e.slot ? `${day(e.date)}, ${clock(e.slot)}` : `Sent ${day(new Date(e.created_at).toISOString().slice(0, 10))}`, open: !["won", "closed"].includes(e.status),
});

/** Every request this browser made or unlocked, newest first. */
export async function myRequests() {
  const all = await Promise.all((await myRefs()).map(async (ref) => {
    if (ref.startsWith("MXB")) { const b = await bookingByRef(ref); return b && ofBooking(b); }
    const e = await enquiryByRef(ref);
    return e && ofEnquiry(e);
  }));
  return all.filter((x) => !!x);
}

/** Everything made with a signed-in customer's number, on any device, newest first. */
export async function accountRequests(customerId: number) {
  const [bookings, enquiries] = await Promise.all([listBookings({ customerId }), listEnquiries({ customerId })]);
  return [...bookings.map((b) => [b.created_at, ofBooking(b)] as const), ...enquiries.map((e) => [e.created_at, ofEnquiry(e)] as const)]
    .sort(([a], [b]) => +new Date(b) - +new Date(a)).map(([, r]) => r);
}

/** The signed-in customer's requests, then any others this browser holds, such as one made with another number. */
export async function allMyRequests(customerId?: number) {
  const [account, device] = await Promise.all([customerId ? accountRequests(customerId) : [], myRequests()]);
  return [...account, ...device.filter((d) => !account.some((a) => a.ref === d.ref))];
}
