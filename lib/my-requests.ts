import "server-only";
import { bookingByRef } from "./bookings.ts";
import { enquiryByRef } from "./enquiries.ts";
import { bookingLabel, enquiryPublicLabel, enquiryTypeLabel } from "./options.ts";
import { myRefs } from "./visitor.ts";

/** Every request this browser made or unlocked, newest first. */
export async function myRequests() {
  const all = await Promise.all((await myRefs()).map(async (ref) => {
    if (ref.startsWith("MXB")) { const b = await bookingByRef(ref); return b && { ref, title: b.service_name, about: `${b.make} ${b.model}`, status: bookingLabel(b) }; }
    const e = await enquiryByRef(ref);
    return e && { ref, title: enquiryTypeLabel[e.type], about: e.subject, status: enquiryPublicLabel[e.status] };
  }));
  return all.filter((x) => !!x);
}
