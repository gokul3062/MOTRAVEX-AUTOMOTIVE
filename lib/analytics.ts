import { addDays, today } from "./dates.ts";
import { query } from "./db.ts";

/** A moment stored in UTC, as the day it was in India. */
const on = (col: string) => `(${col} AT TIME ZONE 'Asia/Kolkata')::date`;

export type Totals = { visitors: number; views: number; carViewers: number; phone: number; enquiries: number; bookings: number; income: number; sold: number; soldValue: number };
const totals = async (from: string, to: string) => (await query<Totals>(`SELECT
  (SELECT count(DISTINCT visitor)::int FROM page_views WHERE day BETWEEN $1 AND $2) AS visitors,
  (SELECT count(*)::int FROM page_views WHERE day BETWEEN $1 AND $2) AS views,
  (SELECT count(DISTINCT visitor)::int FROM page_views WHERE day BETWEEN $1 AND $2 AND vehicle_id IS NOT NULL) AS "carViewers",
  (SELECT count(DISTINCT visitor)::int FROM page_views WHERE day BETWEEN $1 AND $2 AND phone) AS phone,
  (SELECT count(*)::int FROM enquiries WHERE ${on("created_at")} BETWEEN $1 AND $2) AS enquiries,
  (SELECT count(*)::int FROM service_bookings WHERE ${on("created_at")} BETWEEN $1 AND $2) AS bookings,
  (SELECT coalesce(sum(amount),0)::float8 FROM vehicle_service_history WHERE done_on BETWEEN $1 AND $2) AS income,
  (SELECT count(*)::int FROM vehicles WHERE status='sold' AND sold_on BETWEEN $1 AND $2) AS sold,
  (SELECT coalesce(sum(price),0)::float8 FROM vehicles WHERE status='sold' AND sold_on BETWEEN $1 AND $2) AS "soldValue"`, [from, to]))[0];

type Count = { label: string; n: number };

/** Everything on the analytics page, for the last `days` days including today. */
export async function report(days: number) {
  const to = today(), from = addDays(to, 1 - days);
  const span = [from, to];
  const [now, before, daily, sources, cars, services, times, outcomes, reply, stock, months, staff] = await Promise.all([
    totals(from, to), totals(addDays(from, -days), addDays(from, -1)),
    query<{ day: string; visitors: number; requests: number }>(`SELECT d::date::text AS day,
      (SELECT count(DISTINCT visitor)::int FROM page_views WHERE day=d::date) AS visitors,
      (SELECT count(*)::int FROM enquiries WHERE ${on("created_at")}=d::date) + (SELECT count(*)::int FROM service_bookings WHERE ${on("created_at")}=d::date) AS requests
      FROM generate_series($1::date, $2::date, interval '1 day') d ORDER BY 1`, span),
    query<Count>("SELECT source AS label, count(DISTINCT visitor)::int AS n FROM page_views WHERE day BETWEEN $1 AND $2 GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 7", span),
    query<{ id: number; label: string; n: number; asked: number; age: number; status: string }>(`SELECT v.id, v.make || ' ' || v.model AS label, v.status, count(DISTINCT p.visitor)::int AS n,
      (SELECT count(*)::int FROM enquiries WHERE vehicle_id=v.id AND ${on("created_at")} BETWEEN $1 AND $2) AS asked, (now()::date - v.created_at::date) AS age
      FROM page_views p JOIN vehicles v ON v.id=p.vehicle_id WHERE p.day BETWEEN $1 AND $2 GROUP BY v.id ORDER BY n DESC, v.id LIMIT 8`, span),
    query<Count & { home: number }>(`SELECT service_name AS label, count(*)::int AS n, count(*) FILTER (WHERE place='home')::int AS home FROM service_bookings WHERE ${on("created_at")} BETWEEN $1 AND $2 GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 8`, span),
    query<{ weekday: number; slot: string; n: number }>(`SELECT extract(isodow FROM date::date)::int AS weekday, slot, count(*)::int AS n FROM (
      SELECT date, slot FROM service_bookings WHERE ${on("created_at")} BETWEEN $1 AND $2 UNION ALL
      SELECT date, slot FROM enquiries WHERE type='viewing' AND date IS NOT NULL AND ${on("created_at")} BETWEEN $1 AND $2) t GROUP BY 1,2`, span),
    query<{ status: string; n: number }>(`SELECT status, count(*)::int AS n FROM enquiries WHERE ${on("created_at")} BETWEEN $1 AND $2 GROUP BY 1`, span),
    query<{ hours: number | null }>(`SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM first - created_at) / 3600)::float8 AS hours FROM (
      SELECT e.created_at, (SELECT min(created_at) FROM follow_up_notes WHERE enquiry_id=e.id AND staff_id IS NOT NULL) AS first FROM enquiries e WHERE ${on("e.created_at")} BETWEEN $1 AND $2
      UNION ALL SELECT b.created_at, (SELECT min(created_at) FROM follow_up_notes WHERE booking_id=b.id AND staff_id IS NOT NULL) FROM service_bookings b WHERE ${on("b.created_at")} BETWEEN $1 AND $2) t WHERE first IS NOT NULL`, span),
    query<{ cars: number; value: number; demo: number; age: number | null; a: number; b: number; c: number; d: number }>(`SELECT count(*)::int AS cars, coalesce(sum(price),0)::float8 AS value, count(*) FILTER (WHERE demo)::int AS demo, avg(age)::float8 AS age,
      count(*) FILTER (WHERE age <= 30)::int AS a, count(*) FILTER (WHERE age BETWEEN 31 AND 60)::int AS b, count(*) FILTER (WHERE age BETWEEN 61 AND 90)::int AS c, count(*) FILTER (WHERE age > 90)::int AS d
      FROM (SELECT *, now()::date - created_at::date AS age FROM vehicles WHERE status <> 'sold') t`),
    query<{ month: string; income: number }>(`SELECT to_char(m, 'YYYY-MM') AS month, (SELECT coalesce(sum(amount),0)::float8 FROM vehicle_service_history WHERE date_trunc('month', done_on)=m) AS income
      FROM generate_series(date_trunc('month', $1::date) - interval '11 months', date_trunc('month', $1::date), interval '1 month') m ORDER BY 1`, [to]),
    query<{ name: string; enquiries: number; bookings: number; notes: number }>(`SELECT s.name, (SELECT count(*)::int FROM enquiries WHERE assigned_to=s.id AND status NOT IN ('won','closed')) AS enquiries,
      (SELECT count(*)::int FROM service_bookings WHERE assigned_to=s.id AND status IN ('pending','confirmed','in_progress')) AS bookings,
      (SELECT count(*)::int FROM follow_up_notes WHERE staff_id=s.id AND ${on("created_at")} BETWEEN $1 AND $2) AS notes FROM staff_users s WHERE s.active ORDER BY s.name`, span),
  ]);
  return { from, to, now, before, daily, sources, cars, services, times, outcomes, replyHours: reply[0].hours, stock: stock[0], months, staff };
}
