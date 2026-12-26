"use client";
import { reminderSent } from "@/app/admin/actions";

/** Opens WhatsApp with the message written, and notes that it was sent. */
export function Reminder({ href, customerId, vehicleId, body }: { href: string; customerId: number; vehicleId: number; body: string }) {
  return <a href={href} target="_blank" rel="noreferrer" className="button line small" onClick={() => void reminderSent(customerId, vehicleId, body)}>Remind on WhatsApp</a>;
}
