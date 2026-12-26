import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Bars, Columns } from "@/components/admin/charts";
import { Panel, Tabs, Title } from "@/components/admin/ui";
import { report } from "@/lib/analytics";
import { business } from "@/lib/business";
import { cn } from "@/lib/cn";
import { clock, day, rupees, shortRupees } from "@/lib/format";
import { ENQUIRY_STATUSES, enquiryStatusLabel } from "@/lib/options";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Analytics" };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const spell = (hours: number | null) => (hours === null ? "–" : hours < 1 ? `${Math.max(1, Math.round(hours * 60))} min` : hours < 48 ? `${Math.round(hours)} h` : `${Math.round(hours / 24)} days`);
const share = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "–");

function Tile({ label, value, now, before, note }: { label: string; value: string; now?: number; before?: number; note?: string }) {
  const change = now !== undefined && before ? Math.round(((now - before) / before) * 100) : null;
  return (
    <li className="border-b border-r border-line p-5"><p className="text-[0.975rem] text-muted">{label}</p><p className="display my-2 text-[clamp(1.6rem,2.4vw,2.25rem)]">{value}</p>
      <p className="text-[0.9375rem] text-muted">{change !== null ? <><span className="font-semibold text-fg">{change > 0 ? "↑" : change < 0 ? "↓" : ""} {Math.abs(change)}%</span> on the period before</> : (note ?? "Nothing earlier to compare")}</p></li>
  );
}
const Two = ({ children }: { children: ReactNode }) => <div className="grid gap-12 xl:grid-cols-2 xl:gap-16 [&>*]:min-w-0">{children}</div>;

export default async function Analytics({ searchParams }: PageProps<"/admin/analytics">) {
  await requireStaff();
  const asked = Number((await searchParams).days);
  const days = [7, 30, 90].includes(asked) ? asked : 30;
  const r = await report(days);
  const { now, before, stock } = r;
  const requests = now.enquiries + now.bookings;
  const busiest = Math.max(1, ...r.times.map((t) => t.n));
  const short = (d: string) => day(d).split(" ").slice(1, 3).join(" ");
  return (
    <>
      <Title action={<nav aria-label="Downloads" className="flex flex-wrap gap-x-5 gap-y-1 text-[0.9375rem]"><span className="text-muted">Download</span>{["customers", "enquiries", "bookings", "cars"].map((x) => <a key={x} href={`/admin/export/${x}`} className="link">{x}</a>)}</nav>}>Analytics</Title>
      <Tabs base="/admin/analytics" name="days" now={days === 30 ? "" : String(days)} items={[["7", "7 days"], ["", "30 days"], ["90", "90 days"]]} />
      <p className="mb-6 text-muted">{day(r.from)} to {day(r.to)}, India time. Visits by signed-in staff aren&rsquo;t counted.</p>
      <ul className="mb-14 grid grid-cols-2 border-l border-t border-line lg:grid-cols-4">
        <Tile label="Visitors" value={now.visitors.toLocaleString("en-IN")} now={now.visitors} before={before.visitors} />
        <Tile label="Enquiries" value={String(now.enquiries)} now={now.enquiries} before={before.enquiries} />
        <Tile label="Service bookings" value={String(now.bookings)} now={now.bookings} before={before.bookings} />
        <Tile label="Workshop income" value={shortRupees(now.income)} now={now.income} before={before.income} />
        <Tile label="Cars sold" value={String(now.sold)} now={now.sold} before={before.sold} note={now.sold ? `${shortRupees(now.soldValue)} in all` : undefined} />
        <Tile label="First reply, typical" value={spell(r.replyHours)} note="From a request to the first staff note" />
        <Tile label="Cars in stock" value={String(stock.cars)} note={`Worth ${shortRupees(stock.value)}${stock.demo ? `, ${stock.demo} demo` : ""}`} />
        <Tile label="On a phone" value={share(now.phone, now.visitors)} note="Share of visitors" />
      </ul>
      <div className="grid gap-14">
        <Two>
          <Panel title="Visitors a day"><Columns name="Visitors" data={r.daily.map((d) => ({ label: day(d.day), short: short(d.day), value: d.visitors }))} /></Panel>
          <Panel title="Enquiries and bookings a day"><Columns name="Requests" data={r.daily.map((d) => ({ label: day(d.day), short: short(d.day), value: d.requests }))} /></Panel>
        </Two>
        <Two>
          <Panel title="From visit to request"><Bars none="Counts appear once people visit the site." rows={[{ label: "Visited the site", value: now.visitors }, { label: "Opened a car", value: now.carViewers, note: `${share(now.carViewers, now.visitors)} of visitors` }, { label: "Sent an enquiry or booking", value: requests, note: `${share(requests, now.visitors)} of visitors` }]} /></Panel>
          <Panel title="Where visitors come from"><Bars none="No visits in this period." rows={r.sources.map((s) => ({ label: s.label, value: s.n }))} /><p className="mt-5 text-[0.9375rem] text-muted">To see an advert or post by name, add ?utm_source=its-name to the link you share.</p></Panel>
        </Two>
        <Two>
          <Panel title="Most viewed cars"><Bars none="No cars were opened in this period." rows={r.cars.map((c) => ({ label: `${c.label}${c.status === "sold" ? " (sold)" : ""}`, value: c.n, href: `/admin/vehicles/${c.id}`, note: `${c.asked} ${c.asked === 1 ? "enquiry" : "enquiries"}, listed ${c.age} ${c.age === 1 ? "day" : "days"}` }))} /></Panel>
          <Panel title="Services asked for"><Bars none="No bookings in this period." rows={r.services.map((s) => ({ label: s.label, value: s.n, note: s.home > 0 && `${s.home} at home` }))} /></Panel>
        </Two>
        <Panel title="Workshop income by month"><Columns name="Income" money data={r.months.map((m) => { const [y, mo] = m.month.split("-"); const name = MONTHS[Number(mo) - 1]; return { label: `${name} ${y}`, short: name, value: m.income, text: rupees(m.income) }; })} /><p className="mt-3 text-[0.9375rem] text-muted">From the amount entered when a booking is completed.</p></Panel>
        <Two>
          <Panel title="When people want to come">
            <div className="overflow-x-auto"><table className="figures w-full min-w-96 table-fixed border-separate border-spacing-0.5 text-center"><thead><tr><td className="w-24" />{WEEK.filter((_, i) => !business.closedWeekdays.includes((i + 1) % 7)).map((w) => <th key={w} scope="col" className="pb-1 font-normal text-muted">{w}</th>)}</tr></thead>
              <tbody>{business.slots.map((s) => <tr key={s}><th scope="row" className="whitespace-nowrap pr-3 text-right font-normal text-muted">{clock(s)}</th>{WEEK.map((w, i) => { if (business.closedWeekdays.includes((i + 1) % 7)) return null; const n = r.times.find((t) => t.weekday === i + 1 && t.slot === s)?.n ?? 0; return <td key={w} className={cn("h-11", n / busiest > 0.55 && "text-obsidian")} style={{ background: n ? `color-mix(in oklab, #c08a2e ${20 + (n / busiest) * 80}%, #1b1c1e)` : "#1b1c1e" }}>{n || ""}</td>; })}</tr>)}</tbody></table></div>
            <p className="mt-3 text-[0.9375rem] text-muted">Times asked for in bookings and viewings made in this period. Stronger colour means more.</p>
          </Panel>
          <Panel title="Where enquiries stand"><Bars none="No enquiries in this period." rows={ENQUIRY_STATUSES.map((s) => ({ label: enquiryStatusLabel[s], value: r.outcomes.find((o) => o.status === s)?.n ?? 0 }))} /></Panel>
        </Two>
        <Two>
          <Panel title="How long cars have been in stock"><Bars none="No cars in stock." rows={[["Up to 30 days", stock.a], ["31 to 60 days", stock.b], ["61 to 90 days", stock.c], ["Over 90 days", stock.d]].map(([label, value]) => ({ label: String(label), value: Number(value) }))} />{stock.age !== null && <p className="mt-5 text-muted">{Math.round(stock.age)} {Math.round(stock.age) === 1 ? "day" : "days"} on average</p>}</Panel>
          <Panel title="Team"><div className="overflow-x-auto"><table className="figures w-full min-w-80"><thead><tr className="text-left text-muted"><th className="pb-2 font-normal">Name</th><th className="pb-2 text-right font-normal">Open enquiries</th><th className="pb-2 text-right font-normal">Open bookings</th><th className="pb-2 text-right font-normal">Notes written</th></tr></thead><tbody>{r.staff.map((s) => <tr key={s.name} className="border-t border-line"><td className="py-2.5">{s.name}</td><td className="text-right">{s.enquiries}</td><td className="text-right">{s.bookings}</td><td className="text-right">{s.notes}</td></tr>)}</tbody></table></div></Panel>
        </Two>
      </div>
    </>
  );
}
