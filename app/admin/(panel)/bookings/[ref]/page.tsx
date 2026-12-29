import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MailPanel } from "@/components/admin/MailPanel";
import { AssignField, Badge, Facts, NotesPanel, Panel, Title } from "@/components/admin/ui";
import { ActionForm, Input, Submit, Textarea } from "@/components/form";
import { SlotPicker } from "@/components/SlotPicker";
import { bookingByRef } from "@/lib/bookings";
import { business, whatsappLink } from "@/lib/business";
import { customerVehicleHistory } from "@/lib/customers";
import { openDays, today } from "@/lib/dates";
import { notesFor } from "@/lib/enquiries";
import { clock, day, km, rupees, stamp } from "@/lib/format";
import { bookingLabel, bookingMoves } from "@/lib/options";
import { listStaff, requireStaff } from "@/lib/staff";
import { finishBooking, giveBooking, shiftBooking, stepBooking } from "../../../actions";

export const metadata: Metadata = { title: "Booking" };
const stepLabel: Record<string, string> = { confirmed: "Confirm booking", rejected: "Turn down", in_progress: "Car is in the workshop", cancelled: "Cancel booking", pending: "Reopen" };

export default async function BookingPage({ params }: PageProps<"/admin/bookings/[ref]">) {
  await requireStaff();
  const b = await bookingByRef((await params).ref);
  if (!b) notFound();
  const [notes, staff, history] = await Promise.all([notesFor({ bookingId: b.id }), listStaff(), customerVehicleHistory(b.customer_vehicle_id)]);
  const home = b.place === "home";
  const moves = bookingMoves[b.status];
  const when = `${day(b.date)}, ${clock(b.slot)}`;
  const car = `${b.make} ${b.model}`;
  const text = { pending: `we have your request for ${b.service_name.toLowerCase()} on ${when}`, confirmed: `your ${car} is booked in for ${b.service_name.toLowerCase()} on ${when}`, in_progress: home ? `our technician has set out for your ${car}` : `your ${car} is with us`, completed: `the work on your ${car} is finished`, rejected: `we can't take your ${car} on ${when}. Is there another day that suits you`, cancelled: `your booking for ${when} is cancelled` }[b.status];
  return (
    <>
      <Title back={["/admin/bookings", "Bookings"]} action={<Badge status={b.status}>{bookingLabel(b)}</Badge>}>{b.service_name}</Title>
      <div className="grid gap-12 xl:grid-cols-[1.5fr_1fr]">
        <div className="grid content-start gap-12">
          <Panel><Facts rows={[["Time", when], ["Where", home ? <>{b.address}{"\n"}{b.pincode}{"\n"}<a className="link" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${b.pin_lat !== null ? `${b.pin_lat},${b.pin_lng}` : encodeURIComponent(`${b.address} ${b.pincode}`)}`}>{b.pin_lat !== null ? "Open the pin in Maps" : "Open in Maps"}</a></> : "Workshop"], ["Parked in", b.parking], ["Car", [b.year, car].filter(Boolean).join(" ")], ["Registration", b.registration], ["Kilometres", b.km !== null && km(b.km)], ["Message", b.message], ["Reference", b.ref], ["Received", stamp(b.created_at)]]} />
            {moves.some((m) => m !== "completed") && <div className="mt-6 flex flex-wrap gap-2">{moves.filter((m) => m !== "completed").map((m) => <ActionForm key={b.status + m} action={stepBooking.bind(null, b.ref, b.status, m)}><Submit className={m === "confirmed" ? "small" : "line small"} pendingText="Saving…" confirm={m === "rejected" || m === "cancelled" ? `${stepLabel[m]}? The customer will see this on their request page.` : undefined}>{home && m === "in_progress" ? "Technician has set out" : stepLabel[m]}</Submit></ActionForm>)}</div>}
          </Panel>
          {moves.includes("completed") && (
            <Panel title="Finish the job"><p className="mb-5 text-muted">This goes on the car&rsquo;s service record, which the customer can see. The next service date is used for reminders.</p>
              <ActionForm action={finishBooking.bind(null, b.ref)}><div className="grid gap-5 sm:grid-cols-3"><Textarea name="work" label="Work done" wide /><Input name="done_on" label="Date" type="date" defaultValue={today()} max={today()} /><Input name="km" label="Kilometres" inputMode="numeric" optional /><Input name="amount" label="Amount in rupees" hint="Only staff see this." inputMode="numeric" optional /><Input name="next_service_on" label="Next service on" type="date" min={today()} optional /><Input name="next_service_km" label="Next service at, km" inputMode="numeric" optional /></div><Submit className="small justify-self-start" pendingText="Saving…">Complete booking</Submit></ActionForm>
            </Panel>)}
          {(b.status === "pending" || b.status === "confirmed") && <details className="group border-t border-rule pt-5"><summary className="heading flex list-none items-center justify-between text-xl hover:text-accent">Move to another time<svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="1.6" className="transition-transform group-open:rotate-180" aria-hidden><path d="m1 1.5 5 5 5-5" /></svg></summary><div className="pt-5"><ActionForm key={b.date + b.slot} action={shiftBooking.bind(null, b.ref)}><SlotPicker kind={home ? "home" : "service"} days={openDays()} slots={business.slots} initial={{ date: b.date, slot: b.slot }} /><Submit className="line small justify-self-start" pendingText="Moving…">Move booking</Submit></ActionForm></div></details>}
          <NotesPanel id={b.ref} notes={notes} />
          <MailPanel to={b.contact_email || b.email} name={b.contact_name} subject={b.service_name} about={b.ref} />
        </div>
        <div className="grid content-start gap-12">
          <Panel title="Contact"><Facts rows={[["Name", b.contact_name], ["Phone", <a key="p" className="underline underline-offset-4" href={`tel:${b.phone}`}>{b.phone}</a>], ["Email", b.contact_email || b.email]]} /><div className="mt-5 flex flex-wrap gap-2"><a className="button line small" target="_blank" rel="noreferrer" href={whatsappLink(`Hello ${b.contact_name}, this is MOTRAVEX AUTOMOTIVE: ${text}. Reference ${b.ref}.`, b.phone)!}>Message on WhatsApp</a><Link className="button line small" href={`/admin/customers/${b.customer_id}`}>Customer record</Link></div></Panel>
          <Panel title="Staff"><ActionForm key={b.assigned_to} action={giveBooking.bind(null, b.ref)}><AssignField staff={staff} now={b.assigned_to} /><Submit className="small justify-self-start" pendingText="Saving…">Update</Submit></ActionForm></Panel>
          <Panel title="This car's record">{history.length ? <ol>{history.map((h) => <li key={h.id} className="border-b border-line py-3"><p className="figures text-[0.9375rem] text-muted">{[day(h.done_on), h.km !== null && km(h.km), h.amount !== null && rupees(h.amount)].filter(Boolean).join(", ")}</p><p className="whitespace-pre-line">{h.work}</p></li>)}</ol> : <p className="text-muted">No earlier work recorded.</p>}</Panel>
        </div>
      </div>
    </>
  );
}
