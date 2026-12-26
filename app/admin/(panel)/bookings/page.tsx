import type { Metadata } from "next";
import { Badge, Empty, Row, Tabs, Title } from "@/components/admin/ui";
import { listBookings } from "@/lib/bookings";
import { clock, day } from "@/lib/format";
import { bookingLabel, bookingStatusLabel } from "@/lib/options";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Bookings" };

export default async function Bookings({ searchParams }: PageProps<"/admin/bookings">) {
  await requireStaff();
  const asked = String((await searchParams).status ?? "");
  const status = asked === "all" || Object.hasOwn(bookingStatusLabel, asked) ? asked : "open";
  const list = await listBookings({ status: status === "all" ? "" : status });
  return (
    <>
      <Title>Bookings</Title>
      <Tabs base="/admin/bookings" name="status" now={status === "open" ? "" : status} items={[["", "Open"], ...Object.entries(bookingStatusLabel), ["all", "All"]]} />
      {list.length ? <ul className="border-t border-line">{list.map((b) => <Row key={b.id} href={`/admin/bookings/${b.ref}`} title={b.service_name} detail={[b.place === "home" && `Home visit, ${b.pincode}`, `${b.make} ${b.model}`, b.registration, b.contact_name, b.assignee && `with ${b.assignee}`].filter(Boolean).join(", ")} side={<><Badge status={b.status}>{bookingLabel(b)}</Badge><span className="mt-1 block text-[0.9375rem] text-muted">{day(b.date)}, {clock(b.slot)}</span></>} />)}</ul> : <Empty>No bookings here.</Empty>}
    </>
  );
}
