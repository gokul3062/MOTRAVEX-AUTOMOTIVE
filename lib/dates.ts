import { business } from "./business.ts";

/** Today in India, as YYYY-MM-DD, wherever the server runs. */
export const today = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);

export function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Days a customer may pick: from tomorrow, skipping days the business is closed. */
export function openDays(from = today()) {
  const days: string[] = [];
  for (let i = 1; i <= business.bookingWindowDays; i++) {
    const d = addDays(from, i);
    if (!business.closedWeekdays.includes(new Date(`${d}T00:00:00Z`).getUTCDay())) days.push(d);
  }
  return days;
}
