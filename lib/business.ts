/** Everything about the business that may change. Edit here; pages pick it up. */
export const business = {
  name: "MOTRAVEX AUTOMOTIVE",
  tagline: "Where Luxury Meets Performance.",
  signoff: "Beyond Ownership. Beyond Ordinary.",
  // Leave blank until real; blank values, and the buttons that need them, are not shown on the site.
  phone: "",
  /** Digits only with country code, e.g. 919876543210 */
  whatsapp: "",
  email: "",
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
