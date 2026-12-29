import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { ActionForm, Submit } from "@/components/form";
import { bookingByRef } from "@/lib/bookings";
import { messages, whatsappLink } from "@/lib/business";
import { Crumbs } from "@/components/site/Crumbs";
import { cn } from "@/lib/cn";
import { customerVehicleHistory, customerVehicles } from "@/lib/customers";
import { enquiryByRef } from "@/lib/enquiries";
import { clock, day, km } from "@/lib/format";
import { bookingLabel, customerCanCancel, enquiryPublicLabel } from "@/lib/options";
import { mayOpen } from "@/lib/account";
import { cancelMyBooking } from "../../actions";

export const metadata: Metadata = { title: "Your request", robots: { index: false } };

type View = { heading: string; next: string; status: string; steps: string[]; at: number; rows: [string, ReactNode][]; extra?: ReactNode };

async function booking(ref: string): Promise<View | undefined> {
  const b = await bookingByRef(ref);
  if (!b) return;
  const home = b.place === "home";
  const stopped = b.status === "rejected" || b.status === "cancelled";
  // Shown only once staff have accepted a booking, so a stranger can't read a car's record by typing its plate.
  const known = ["confirmed", "in_progress", "completed"].includes(b.status);
  const [history, cars] = known ? await Promise.all([customerVehicleHistory(b.customer_vehicle_id), customerVehicles(b.customer_id)]) : [[], []];
  const car = cars.find((c) => c.id === b.customer_vehicle_id);
  return {
    heading: b.service_name, status: bookingLabel(b),
    next: { pending: home ? "We'll check your area and call you to confirm the time and the cost of the visit." : "We'll check the workshop and contact you to confirm this time.", confirmed: home ? "You're booked in. We'll come to you." : "You're booked in. We'll see you then.", in_progress: home ? "Our technician has set out, or is already with your car." : "Your car is with us.", completed: "The work is finished and has been added to your car's record.",
      rejected: "We couldn't take this booking. Please choose another time or contact us.", cancelled: "This booking is cancelled." }[b.status],
    steps: ["Requested", "Confirmed", home ? "On the way" : "In the workshop", "Completed"], at: stopped ? -1 : ["pending", "confirmed", "in_progress", "completed"].indexOf(b.status),
    rows: [["Requested for", `${day(b.date)}, ${clock(b.slot)}`], ["Where", home ? `Your address: ${b.address}, ${b.pincode}` : "Our workshop"], ["Car", [b.year, b.make, b.model].filter(Boolean).join(" ")], ["Registration", b.registration], ["Name", b.contact_name], ["Your note", b.message]],
    extra: (
      <>
        {known && (
          <section className="mt-12"><h2 className="heading text-2xl">Your car&rsquo;s record</h2>
            {(car?.next_service_on || car?.next_service_km) && <p className="mt-4 border-l-2 border-champagne pl-4">Next service due {[car.next_service_on && `on ${day(car.next_service_on)}`, car.next_service_km && `at ${km(car.next_service_km)}`].filter(Boolean).join(" or ")}.</p>}
            {history.length ? <ol className="mt-4 border-t border-rule">{history.map((h) => <li key={h.id} className="grid gap-x-8 border-b border-line py-3 sm:grid-cols-[9rem_7rem_1fr]"><span className="figures">{day(h.done_on)}</span><span className="figures text-muted">{h.km !== null && km(h.km)}</span><span className="whitespace-pre-line">{h.work}</span></li>)}</ol> : <p className="mt-3 text-muted">Work we do on this car will be listed here.</p>}
          </section>
        )}
        <div className="mt-10 flex flex-wrap items-start gap-3">
          {customerCanCancel(b.status) && <ActionForm action={cancelMyBooking.bind(null, ref)}><Submit className="line" pendingText="Cancelling…" confirm="Cancel this booking?">Cancel booking</Submit></ActionForm>}
          {(stopped || b.status === "completed") && <Link href={`/book?again=${ref}`} className="button">Book again</Link>}
        </div>
      </>
    ),
  };
}

async function enquiry(ref: string): Promise<View | undefined> {
  const e = await enquiryByRef(ref);
  if (!e) return;
  const viewing = e.type === "viewing";
  return {
    heading: { vehicle: "Your enquiry", viewing: "Your viewing request", sell: "Your valuation request", general: "Your message" }[e.type], status: enquiryPublicLabel[e.status],
    next: e.status !== "new" ? "" : { vehicle: "We'll reply on the number you gave us.", viewing: "We'll contact you to confirm the time. Please wait for that before you travel.", sell: "Someone on our team will look at your car's details and contact you with a valuation.", general: "We'll reply on the number you gave us." }[e.type],
    steps: viewing ? ["Received", "In touch", "Viewing confirmed"] : ["Received", "In touch", "In discussion", "Completed"],
    at: e.status === "closed" ? -1 : viewing ? { new: 0, contacted: 1, viewing_confirmed: 2, negotiating: 2, won: 2 }[e.status] : { new: 0, contacted: 1, viewing_confirmed: 1, negotiating: 2, won: 3 }[e.status],
    rows: [["About", e.slug ? <Link key="car" href={`/cars/${e.slug}`} className="underline underline-offset-4">{e.subject}</Link> : e.subject], ["Requested for", e.date && e.slot && `${day(e.date)}, ${clock(e.slot)}`],
      ["Kilometres", typeof e.details.km === "number" && km(e.details.km)], ["Condition", typeof e.details.condition === "string" && e.details.condition], ["Photos", e.details.photos?.length || ""], ["Name", e.contact_name], ["Your message", e.message]],
  };
}

export default async function Request({ params, searchParams }: PageProps<"/track/[ref]">) {
  const [{ ref }, { sent }] = await Promise.all([params, searchParams]);
  if (!(await mayOpen(ref))) redirect("/track");
  const v = await (ref.startsWith("MXB") ? booking(ref) : enquiry(ref));
  if (!v) redirect("/track");
  const chat = whatsappLink(messages.request({ ref, about: v.heading, status: v.status }));
  return (
    <>
      <div className="bg-obsidian text-ivory"><div className="wrap pb-12 pt-8 lg:pb-16 lg:pt-11">
        <div className="mb-8"><Crumbs trail={[["/track", "Your requests"]]} here={ref} /></div>
        {sent !== undefined && <p role="status" className="mb-3 text-lg text-champagne-light">Thank you. We have your request.</p>}
        <h1 className="display text-[clamp(2.125rem,4.4vw,4rem)]">{v.heading}</h1>
        <p className="mt-5 text-lg"><strong className="font-semibold">{v.status}</strong>{v.next && <span className="text-stone">. {v.next}</span>}</p>
        <p className="mt-8">Your reference <strong className="heading figures ml-2 select-all text-2xl">{ref}</strong></p>
        <p className="mt-1 text-stone">Keep it. With your mobile number, it brings you back to this page from any device.</p>
      </div></div>
      <div className="on-dark bg-obsidian py-12 lg:py-16"><div className="wrap"><div className="max-w-[52rem]">
        {v.at >= 0 && (
          // Each stage is a plate in the logo's angle; the current one stands taller.
          <ol className="mb-14 flex items-end gap-1.5">
            {v.steps.map((s, i) => (
              <li key={s} aria-current={i === v.at ? "step" : undefined} className="min-w-0 flex-1">
                <span className={cn("arrive block origin-bottom -skew-x-[20deg] transition-[height]", i < v.at ? "h-8 bg-champagne" : i === v.at ? "h-14 bg-accent" : "h-8 border border-edge")} />
                <span className={cn("mt-3 block text-[0.9375rem] leading-snug", i === v.at ? "font-semibold" : "text-muted")}>{s}</span>
              </li>
            ))}
          </ol>
        )}
        <dl className="border-t border-rule">{v.rows.filter(([, x]) => x).map(([k, x]) => <div key={k} className="grid gap-x-8 border-b border-line py-3 sm:grid-cols-[12rem_1fr]"><dt className="text-muted">{k}</dt><dd className="figures whitespace-pre-line break-words font-medium">{x}</dd></div>)}</dl>
        {v.extra}
        <p className="mt-10 flex flex-wrap gap-x-8 gap-y-3">{chat && <a href={chat} className="link">Message us on WhatsApp</a>}<Link href="/account" className="link">All my requests</Link></p>
      </div></div></div>
    </>
  );
}
