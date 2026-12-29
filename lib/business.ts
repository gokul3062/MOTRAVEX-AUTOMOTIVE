/** Everything about the business that may change. Edit here; pages pick it up. */
export const business = {
  name: "MOTRAVEX AUTOMOTIVE",
  tagline: "Where Luxury Meets Performance.",
  signoff: "Beyond Ownership. Beyond Ordinary.",
  // Leave blank until real; blank values, and the buttons that need them, are not shown on the site.
  phone: "+91 88383 94244",
  /** Digits only with country code, e.g. 919876543210 */
  whatsapp: "918838394244",
  email: "pkautodynamics@gmail.com",
  address: "",
  mapUrl: "",
  hours: "",
  /** Times customers may ask for. */
  slots: ["10:00", "12:00", "14:00", "16:00"],
  /** 0 = Sunday */
  closedWeekdays: [0],
  bookingWindowDays: 60,
  /** Cars the workshop can take in per slot. */
  workshopCapacity: 3,
  /** Home visits that can go out per slot. */
  homeVisitCapacity: 1,
};

export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const whatsappLink = (text: string, to: string = business.whatsapp) =>
  to ? `https://wa.me/${to.replace(/\D/g, "")}?text=${encodeURIComponent(text)}` : null;

/** "918838394244" as "+91 88383 94244". */
export const phoneText = (digits: string) => {
  const d = digits.replace(/\D/g, "");
  return d.length === 12 && d.startsWith("91") ? `+91 ${d.slice(2, 7)} ${d.slice(7)}` : `+${d}`;
};

/** An email link that opens with a subject and a greeting already written. */
export const mailLink = (subject = `Enquiry from the ${business.name} website`) =>
  business.email ? `mailto:${business.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`Hello ${business.name},\n\n`)}` : null;

/*
 * What a customer's WhatsApp opens with when they press one of our buttons. They can change it before sending.
 * *Stars* make bold text in WhatsApp. The cursor lands at the end, so each message ends where the customer carries on.
 */
const hello = `Hello ${business.name},`;
export const messages = {
  general: () => `${hello}\n\nI'm writing from your website. My question is: `,
  car: (c: { name: string; details: string; url: string }) =>
    `${hello}\n\nI'm interested in this car:\n*${c.name}*\n${c.details}\n${c.url}\n\nIs it still available? Please share more details.`,
  service: (s: { name: string; url: string }) => `${hello}\n\nI'd like to know more about *${s.name}*.\n${s.url}\n\nMy car is a `,
  request: (r: { ref: string; about: string; status: string }) => `${hello}\n\nI'm writing about my request *${r.ref}*\n${r.about}\nStatus: ${r.status}\n\n`,
};
