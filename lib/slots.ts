import { business } from "./business.ts";
import { openDays } from "./dates.ts";
import { type Query, query } from "./db.ts";
import { FlowError } from "./refs.ts";

export type SlotKind = "service" | "home" | "viewing";

/** Times still open on a day. The workshop takes several cars at once and home visits have their own team; a car for sale has one viewing at a time. */
export async function freeSlots(kind: SlotKind, date: string, vehicleId?: number, q: Query = query): Promise<string[]> {
  if (!openDays().includes(date)) return [];
  const taken = kind !== "viewing"
    ? await q<{ slot: string; n: number }>(
      "SELECT slot, count(*)::int AS n FROM service_bookings WHERE date=$1 AND place=$2 AND status NOT IN ('rejected','cancelled') GROUP BY slot", [date, kind === "home" ? "home" : "workshop"])
    : await q<{ slot: string; n: number }>(
      "SELECT slot, count(*)::int AS n FROM enquiries WHERE type='viewing' AND date=$1 AND vehicle_id=$2 AND status <> 'closed' GROUP BY slot", [date, vehicleId ?? 0]);
  const limit = { service: business.workshopCapacity, home: business.homeVisitCapacity, viewing: 1 }[kind];
  const count = new Map(taken.map((t) => [t.slot, t.n]));
  return business.slots.filter((s) => (count.get(s) ?? 0) < limit);
}

/** The first workshop time still open, for the home page. */
export async function nextOpening() {
  for (const date of openDays().slice(0, 14)) { const [slot] = await freeSlots("service", date); if (slot) return { date, slot }; }
  return null;
}

/** Call inside a transaction, before saving. Requests for the same day take turns, so the last place goes to one person. */
export async function claimSlot(q: Query, kind: SlotKind, date: string, slot: string, vehicleId?: number) {
  await q("SELECT pg_advisory_xact_lock(hashtext($1))", [`${kind}:${date}`]);
  if (!(await freeSlots(kind, date, vehicleId, q)).includes(slot))
    throw new FlowError("That time has just been taken. Please pick another.");
}
