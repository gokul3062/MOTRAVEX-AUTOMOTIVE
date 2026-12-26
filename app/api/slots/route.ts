import type { NextRequest } from "next/server";
import { freeSlots } from "@/lib/slots";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const asked = q.get("kind");
  const kind = asked === "viewing" || asked === "home" ? asked : "service";
  const vehicle = Number(q.get("vehicle"));
  const slots = await freeSlots(kind, q.get("date") ?? "", Number.isInteger(vehicle) && vehicle > 0 && vehicle < 2 ** 31 ? vehicle : undefined);
  return Response.json(slots, { headers: { "Cache-Control": "no-store" } });
}
