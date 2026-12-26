import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MailPanel } from "@/components/admin/MailPanel";
import { AssignField, Badge, Facts, NotesPanel, Panel, Title } from "@/components/admin/ui";
import { ActionForm, Select, Submit } from "@/components/form";
import { whatsappLink } from "@/lib/business";
import { enquiryByRef, notesFor } from "@/lib/enquiries";
import { clock, day, km, stamp } from "@/lib/format";
import { photoUrl } from "@/lib/media-url";
import { enquiryStatusLabel, enquiryTypeLabel, optionsOf } from "@/lib/options";
import { listStaff, requireStaff } from "@/lib/staff";
import { saveEnquiry } from "../../../actions";

export const metadata: Metadata = { title: "Enquiry" };

export default async function EnquiryPage({ params }: PageProps<"/admin/enquiries/[ref]">) {
  await requireStaff();
  const e = await enquiryByRef((await params).ref);
  if (!e) notFound();
  const [notes, staff] = await Promise.all([notesFor({ enquiryId: e.id }), listStaff()]);
  return (
    <>
      <Title back={["/admin/enquiries", "Enquiries"]} action={<Badge status={e.status}>{enquiryStatusLabel[e.status]}</Badge>}>{e.subject}</Title>
      <div className="grid gap-12 xl:grid-cols-[1.5fr_1fr]">
        <div className="grid content-start gap-12">
          <Panel>
            <Facts rows={[["Reference", e.ref], ["Type", enquiryTypeLabel[e.type]], ["Received", stamp(e.created_at)], ["Asked for", e.date && e.slot && `${day(e.date)}, ${clock(e.slot)}`], ["Car", e.vehicle_id && <Link className="underline underline-offset-4" href={`/admin/vehicles/${e.vehicle_id}`}>{e.subject}</Link>],
              ["Kilometres", typeof e.details.km === "number" && km(e.details.km)], ["Condition", String(e.details.condition ?? "")], ["Message", e.message]]} />
            {!!e.details.photos?.length && <ul className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-4">{e.details.photos.map((p, i) => <li key={p}><a href={photoUrl(p, 1600)} target="_blank" rel="noreferrer">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={photoUrl(p, 480)} alt={`Customer's photo ${i + 1}`} className="aspect-[4/3] w-full object-cover" /></a></li>)}</ul>}
          </Panel>
          <NotesPanel id={e.ref} notes={notes} />
          <MailPanel to={e.contact_email || e.email} name={e.contact_name} subject={e.subject} about={e.ref} />
        </div>
        <div className="grid content-start gap-12">
          <Panel title="Contact">
            <Facts rows={[["Name", e.contact_name], ["Phone", <a key="p" className="underline underline-offset-4" href={`tel:${e.phone}`}>{e.phone}</a>], ["Email", e.email && <a className="underline underline-offset-4" href={`mailto:${e.email}`}>{e.email}</a>], ["WhatsApp updates", e.whatsapp_opt_in ? "Agreed" : "Not agreed"]]} />
            <div className="mt-5 flex flex-wrap gap-2"><a className="button line small" target="_blank" rel="noreferrer" href={whatsappLink(`Hello ${e.contact_name}, this is MOTRAVEX AUTOMOTIVE about your request ${e.ref} (${e.subject}).`, e.phone)!}>Reply on WhatsApp</a><Link className="button line small" href={`/admin/customers/${e.customer_id}`}>Customer record</Link></div>
          </Panel>
          <Panel title="Status">
            <ActionForm key={`${e.status}${e.assigned_to}`} action={saveEnquiry.bind(null, e.ref, e.status)}><Select name="status" label="Where it stands" defaultValue={e.status} options={optionsOf(enquiryStatusLabel)} /><AssignField staff={staff} now={e.assigned_to} /><Submit className="small justify-self-start" pendingText="Saving…">Update</Submit></ActionForm>
          </Panel>
        </div>
      </div>
    </>
  );
}
