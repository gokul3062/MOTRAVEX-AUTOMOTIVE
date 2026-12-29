import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MailPanel } from "@/components/admin/MailPanel";
import { Badge, Panel, Row, Title } from "@/components/admin/ui";
import { ActionForm, Check, Input, Submit, Textarea } from "@/components/form";
import { listBookings } from "@/lib/bookings";
import { whatsappLink } from "@/lib/business";
import { customerById, customerVehicleHistory, customerVehicles, notificationsFor } from "@/lib/customers";
import { listEnquiries } from "@/lib/enquiries";
import { clock, day, km, rupees, stamp } from "@/lib/format";
import { bookingLabel, enquiryStatusLabel, enquiryTypeLabel } from "@/lib/options";
import { requireStaff } from "@/lib/staff";
import { saveCustomer, saveCustomerCar } from "../../../actions";

export const metadata: Metadata = { title: "Customer" };
export default async function CustomerPage({ params }: PageProps<"/admin/customers/[id]">) {
  await requireStaff();
  const id = Number((await params).id);
  const c = Number.isInteger(id) ? await customerById(id) : undefined;
  if (!c) notFound();
  const [cars, bookings, enquiries, sent] = await Promise.all([customerVehicles(id), listBookings({ customerId: id }), listEnquiries({ customerId: id }), notificationsFor(id)]);
  const records = await Promise.all(cars.map((v) => customerVehicleHistory(v.id)));
  return (
    <><Title back={["/admin/customers", "Customers"]} action={<div className="flex gap-2"><a className="button line small" href={`tel:${c.phone}`}>Call {c.phone}</a><a className="button line small" target="_blank" rel="noreferrer" href={whatsappLink(`Hello ${c.name}, this is MOTRAVEX AUTOMOTIVE.`, c.phone)!}>WhatsApp</a></div>}>{c.name || c.phone}</Title>
      <div className="grid gap-12 xl:grid-cols-[1.5fr_1fr]">
        <div className="grid content-start gap-12">
          {cars.map((v, i) => (
            <Panel key={v.id} title={`${v.make} ${v.model}`}>
              {records[i].length > 0 && <ol className="mb-6">{records[i].map((h) => <li key={h.id} className="border-b border-line py-3"><p className="figures text-[0.9375rem] text-muted">{[day(h.done_on), h.km !== null && km(h.km), h.amount !== null && rupees(h.amount)].filter(Boolean).join(", ")}</p><p className="whitespace-pre-line">{h.work}</p></li>)}</ol>}
              <ActionForm action={saveCustomerCar.bind(null, id, v.id)}><div className="grid gap-5 sm:grid-cols-3"><Input name="make" label="Brand" defaultValue={v.make} /><Input name="model" label="Model" defaultValue={v.model} /><Input name="year" label="Year" defaultValue={v.year ?? ""} inputMode="numeric" optional /><Input name="registration" label="Registration" defaultValue={v.registration} optional /><Input name="km" label="Kilometres" defaultValue={v.km ?? ""} inputMode="numeric" optional /><Input name="next_service_on" label="Next service on" type="date" defaultValue={v.next_service_on ?? ""} optional /><Input name="next_service_km" label="Next service at, km" defaultValue={v.next_service_km ?? ""} inputMode="numeric" optional /></div><Submit className="line small justify-self-start" pendingText="Saving…">Save car</Submit></ActionForm>
            </Panel>))}
          {bookings.length > 0 && <Panel title="Bookings"><ul>{bookings.map((b) => <Row key={b.id} href={`/admin/bookings/${b.ref}`} title={b.service_name} detail={`${b.make} ${b.model}, ${day(b.date)}, ${clock(b.slot)}`} side={<Badge status={b.status}>{bookingLabel(b)}</Badge>} />)}</ul></Panel>}
          {enquiries.length > 0 && <Panel title="Enquiries"><ul>{enquiries.map((e) => <Row key={e.id} href={`/admin/enquiries/${e.ref}`} title={e.subject} detail={`${enquiryTypeLabel[e.type]}, ${stamp(e.created_at)}`} side={<Badge status={e.status}>{enquiryStatusLabel[e.status]}</Badge>} />)}</ul></Panel>}
        </div>
        <div className="grid content-start gap-12">
          <Panel title="Details"><ActionForm action={saveCustomer.bind(null, id)}><Input name="name" label="Name" defaultValue={c.name} /><Input name="email" label="Email" type="email" defaultValue={c.email} optional /><Textarea name="notes" label="Private notes" hint="Only staff see these." defaultValue={c.notes} optional /><Check name="whatsapp" label="Agreed to WhatsApp updates and reminders" defaultChecked={c.whatsapp_opt_in} /><Submit className="small justify-self-start" pendingText="Saving…">Save</Submit></ActionForm></Panel>
          <MailPanel to={c.email} name={c.name} subject="From MOTRAVEX" about="" />
          {sent.length > 0 && <Panel title="Reminders sent"><ul>{sent.map((s) => <li key={s.id} className="border-b border-line py-3"><p className="text-[0.9375rem] text-muted">{stamp(s.created_at)}</p>{s.body}</li>)}</ul></Panel>}
        </div>
      </div></>
  );
}
