const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const num = new Intl.NumberFormat("en-IN");

export const rupees = (n: number) => inr.format(n);
export const km = (n: number) => `${num.format(n)} km`;

/** ₹1.45 crore / ₹68.5 lakh, the way car prices are spoken in India. */
export function shortRupees(n: number) {
  const trim = (v: number) => String(Number(v.toFixed(2)));
  if (n >= 1e7) return `₹${trim(n / 1e7)} crore`;
  if (n >= 1e5) return `₹${trim(n / 1e5)} lakh`;
  return rupees(n);
}

/** Reads a price as people type it: "75 lakh", "1.5 cr", "75,00,000", or just "75" for 75 lakh. */
export function readRupees(text: string): number | null {
  const m = text.toLowerCase().replace(/[₹,\s]|rs\.?/g, "").match(/^(\d+(?:\.\d+)?)(cr|crores?|l|lakhs?|lacs?)?$/);
  if (!m) return null;
  const n = Number(m[1]);
  return Math.round(n * (m[2]?.startsWith("c") ? 1e7 : m[2] || n < 1000 ? 1e5 : 1));
}
export function readWhole(text: string): number | null {
  const s = text.toLowerCase().replace(/[,\s]|km/g, "");
  return /^\d{1,9}$/.test(s) ? Number(s) : null;
}

export const priceText = (n: number | null) => (n === null ? "Price on request" : shortRupees(n));

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Written out by hand: browsers and Node punctuate Indian dates differently, which breaks server-rendered text. */
export const day = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

export const clock = (slot: string) => {
  const h = Number(slot.slice(0, 2));
  return `${h % 12 || 12}:${slot.slice(3)} ${h < 12 ? "am" : "pm"}`;
};

export const stamp = (at: Date | string) =>
  new Date(at).toLocaleString("en-IN", {
    day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata",
  });
