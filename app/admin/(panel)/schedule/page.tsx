import type { Metadata } from "next";
import Link from "next/link";
import { Title } from "@/components/admin/ui";
import { schedule } from "@/lib/bookings";
import { business } from "@/lib/business";
import { cn } from "@/lib/cn";
import { addDays, today } from "@/lib/dates";
import { clock, day } from "@/lib/format";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Schedule" };
const kinds = { workshop: "Workshop", home: "Home visit", viewing: "Viewing" };

export default async function Schedule({ searchParams }: PageProps<"/admin/schedule">) {
  await requireStaff();
  const asked = String((await searchParams).from ?? "");
  const now = today();
  const start = /^\d{4}-\d{2}-\d{2}$/.test(asked) && !Number.isNaN(Date.parse(asked)) ? asked : now;
  // Always from a Monday, so weeks line up.
  const monday = addDays(start, -((new Date(`${start}T00:00:00Z`).getUTCDay() + 6) % 7));
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const list = await schedule(monday, days[6]);
  const nav = "border border-edge px-3.5 py-2 font-medium transition-colors hover:border-accent hover:text-accent";
  return (
    <>
      <Title action={<nav className="flex gap-1" aria-label="Weeks"><Link className={nav} href={`/admin/schedule?from=${addDays(monday, -7)}`}>Earlier</Link><Link className={nav} href="/admin/schedule">This week</Link><Link className={nav} href={`/admin/schedule?from=${addDays(monday, 7)}`}>Later</Link></nav>}>Schedule</Title>
      <p className="mb-6 text-muted">{day(monday)} to {day(days[6])}. {list.length ? `${list.length} ${list.length === 1 ? "appointment" : "appointments"}.` : "Nothing booked."}</p>
      <ol className="grid gap-px bg-line xl:grid-cols-7">
        {days.map((d) => {
          const [week, n, month] = day(d).split(" ");
          const mine = list.filter((x) => x.date === d);
          const closed = business.closedWeekdays.includes(new Date(`${d}T00:00:00Z`).getUTCDay());
          return (
            <li key={d} className={cn("bg-obsidian p-3 xl:min-h-[26rem]", !mine.length && "max-xl:hidden", d === now && "bg-graphite")}>
              <p className={cn("mb-3 flex items-baseline gap-2", d === now ? "text-accent" : "text-muted")}><strong className="heading figures text-2xl">{n}</strong>{week} {month}{d === now && ", today"}</p>
              {closed && !mine.length && <p className="text-[0.9375rem] text-muted">Closed</p>}
              <ul className="grid gap-2">{mine.map((x) => (
                <li key={x.ref}><Link href={`/admin/${x.ref.startsWith("MXB") ? "bookings" : "enquiries"}/${x.ref}`} className={cn("block border p-2.5 leading-snug transition-colors hover:border-accent", x.status === "pending" || x.status === "new" ? "border-dashed border-edge" : "border-transparent bg-line")}>
                  <span className="figures flex flex-wrap justify-between gap-x-2 text-[0.9375rem]"><strong className="whitespace-nowrap font-semibold">{clock(x.slot)}</strong><span className="text-accent">{kinds[x.kind]}</span></span>
                  <span className="mt-1 block text-[0.975rem]">{x.title}</span><span className="block text-[0.9375rem] text-muted">{x.name}{x.assignee && `, ${x.assignee}`}</span></Link></li>))}
              </ul>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-[0.9375rem] text-muted">A dashed outline means it still needs confirming.</p>
    </>
  );
}
