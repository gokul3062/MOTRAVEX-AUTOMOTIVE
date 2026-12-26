import Link from "next/link";
import { Empty, Panel, Title } from "@/components/admin/ui";
import { Reminder } from "@/components/admin/Reminder";
import { schedule } from "@/lib/bookings";
import { whatsappLink } from "@/lib/business";
import { dueReminders } from "@/lib/customers";
import { addDays, today } from "@/lib/dates";
import { counts, recentActivity } from "@/lib/dashboard";
import { clock, day, km, stamp } from "@/lib/format";
import { requireStaff } from "@/lib/staff";

export default async function Dashboard() {
  const me = await requireStaff();
  const now = today();
  const [n, activity, due, agenda] = await Promise.all([counts(), recentActivity(), dueReminders(), schedule(now, addDays(now, 1))]);
  const tiles = [["New enquiries", n.carEnquiries, "/admin/enquiries?status=new"], ["New selling requests", n.selling, "/admin/enquiries?status=new&type=sell"], ["Bookings to confirm", n.pending, "/admin/bookings?status=pending"], ["Confirmed bookings", n.confirmed, "/admin/bookings?status=confirmed"], ["Unread emails", n.unread, "/admin/inbox?show=unread"], ["Visitors, 7 days", n.visitors, "/admin/analytics?days=7"]] as const;
  return (
    <>
      <Title action={<Link href="/admin/vehicles/new" className="button small">Add a car</Link>}>Hello, {me.name}</Title>
      <ul className="mb-12 grid grid-cols-2 border-l border-t border-line md:grid-cols-3 xl:grid-cols-6">
        {tiles.map(([label, count, href]) => <li key={label} className="border-b border-r border-line"><Link href={href} className="group flex h-full flex-col justify-between gap-5 p-5 transition-colors hover:bg-graphite"><span className="text-[0.975rem] text-muted group-hover:text-fg">{label}</span><strong className={`display figures text-4xl ${count && href.includes("new") || label === "Bookings to confirm" && count ? "text-accent" : ""}`}>{count}</strong></Link></li>)}
      </ul>
      <Panel title="Today and tomorrow" className="mb-12">
        {agenda.length ? <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">{agenda.map((a) => <li key={a.ref}><Link href={`/admin/${a.ref.startsWith("MXB") ? "bookings" : "enquiries"}/${a.ref}`} className="block h-full border border-line p-4 transition-colors hover:border-accent"><span className="figures flex justify-between gap-3 text-[0.9375rem] text-accent"><span>{a.date === now ? "Today" : "Tomorrow"}, {clock(a.slot)}</span><span>{{ workshop: "Workshop", home: "Home visit", viewing: "Viewing" }[a.kind]}</span></span><strong className="mt-1 block font-semibold">{a.title}</strong><span className="text-muted">{a.name}</span></Link></li>)}</ul>
          : <p className="text-muted">Nothing booked. <Link href="/admin/schedule" className="link">See the whole week</Link></p>}
      </Panel>
      <div className="grid gap-12 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Recent activity">
          {activity.length ? <ul>{activity.map((a, i) => <li key={i} className="border-t border-line first:border-0"><Link href={`/admin/${a.ref.startsWith("MXB") ? "bookings" : "enquiries"}/${a.ref}`} className="group block py-3"><span className="flex justify-between gap-4"><strong className="font-semibold group-hover:text-accent">{a.title}</strong><span className="figures shrink-0 text-[0.9375rem] text-muted">{stamp(a.at)}</span></span><span className="line-clamp-2 text-muted">{a.author && `${a.author}: `}{a.body}</span></Link></li>)}</ul>
            : <Empty>Enquiries and bookings will show here as they arrive.</Empty>}
        </Panel>
        <Panel title="Service reminders due">
          {due.length ? <ul>{due.map((r) => {
            const when = [r.next_service_on && `on ${day(r.next_service_on)}`, r.next_service_km && `at ${km(r.next_service_km)}`].filter(Boolean).join(" or ");
            const body = `Hello ${r.name}, your ${r.make} ${r.model} is due for a service ${when}. Reply here and we'll find you a time. MOTRAVEX AUTOMOTIVE`;
            return <li key={r.id} className="border-t border-line py-4 first:border-0 first:pt-0"><Link href={`/admin/customers/${r.customer_id}`} className="font-semibold hover:text-accent">{r.name}</Link><p className="text-muted">{r.make} {r.model}, due {when}</p>{r.last_sent && <p className="text-[0.9375rem] text-muted">Last reminded {stamp(r.last_sent)}</p>}<div className="mt-3"><Reminder href={whatsappLink(body, r.phone)!} customerId={r.customer_id} vehicleId={r.id} body={body} /></div></li>;
          })}</ul> : <p className="text-muted">Nobody is due in the next month. Dates come from completed bookings, and only customers who agreed to WhatsApp reminders are listed.</p>}
        </Panel>
      </div>
    </>
  );
}
