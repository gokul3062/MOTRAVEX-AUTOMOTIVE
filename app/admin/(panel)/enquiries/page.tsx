import type { Metadata } from "next";
import { Badge, Empty, Row, Tabs, Title } from "@/components/admin/ui";
import { listEnquiries } from "@/lib/enquiries";
import { stamp } from "@/lib/format";
import { enquiryStatusLabel, enquiryTypeLabel } from "@/lib/options";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Enquiries" };

export default async function Enquiries({ searchParams }: PageProps<"/admin/enquiries">) {
  await requireStaff();
  const q = await searchParams;
  const type = Object.hasOwn(enquiryTypeLabel, String(q.type)) ? String(q.type) : "";
  const status = q.status === "all" || Object.hasOwn(enquiryStatusLabel, String(q.status)) ? String(q.status) : "open";
  const list = await listEnquiries({ type, status: status === "all" ? "" : status });
  return (
    <>
      <Title>Enquiries</Title>
      <Tabs base="/admin/enquiries" name="type" now={type} keep={{ status: status === "open" ? "" : status }} items={[["", "Every type"], ...Object.entries(enquiryTypeLabel)]} />
      <Tabs base="/admin/enquiries" name="status" now={status === "open" ? "" : status} keep={{ type }} items={[["", "Open"], ...Object.entries(enquiryStatusLabel), ["all", "All"]]} />
      {list.length ? <ul className="border-t border-line">{list.map((e) => <Row key={e.id} href={`/admin/enquiries/${e.ref}`} title={e.subject} detail={[enquiryTypeLabel[e.type], e.contact_name, e.assignee && `with ${e.assignee}`].filter(Boolean).join(", ")} side={<><Badge status={e.status}>{enquiryStatusLabel[e.status]}</Badge><span className="mt-1 block text-[0.9375rem] text-muted">{stamp(e.created_at)}</span></>} />)}</ul> : <Empty>Nothing here. New enquiries appear as soon as they are sent.</Empty>}
    </>
  );
}
