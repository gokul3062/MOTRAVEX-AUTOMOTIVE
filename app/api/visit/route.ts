import { cookies } from "next/headers";
import { today } from "@/lib/dates";
import { query } from "@/lib/db";
import { visitorOfTheDay } from "@/lib/visitor";

/** Counts a page view for the analytics page. No cookie, no address stored; staff and robots are left out. */
export async function POST(req: Request) {
  const done = new Response(null, { status: 204 });
  const agent = req.headers.get("user-agent") ?? "";
  if (req.headers.get("sec-fetch-site") !== "same-origin" || /bot|crawl|spider|preview|headless/i.test(agent) || (await cookies()).has("mx_staff")) return done;
  let v: { path?: unknown; source?: unknown };
  try { v = JSON.parse((await req.text()).slice(0, 1000)); } catch { return done; }
  const path = String(v.path ?? "");
  if (!/^\/[\w\-/]{0,150}$/.test(path)) return done;
  const car = Number(path.match(/^\/cars\/.*-(\d{1,9})$/)?.[1] ?? 0);
  await query("INSERT INTO page_views (day, visitor, path, vehicle_id, source, phone) VALUES ($1,$2,$3,(SELECT id FROM vehicles WHERE id=$4),$5,$6)",
    [today(), await visitorOfTheDay(agent), path, car, String(v.source || "Direct").replace(/[^\w .-]/g, "").slice(0, 60) || "Direct", /Mobi|Android|iPhone/i.test(agent)]);
  return done;
}
