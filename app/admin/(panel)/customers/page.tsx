import type { Metadata } from "next";
import { Empty, Row, Title } from "@/components/admin/ui";
import { listCustomers } from "@/lib/customers";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Customers" };
export default async function Customers({ searchParams }: PageProps<"/admin/customers">) {
  await requireStaff();
  const q = String((await searchParams).q ?? "").trim().slice(0, 60);
  const list = await listCustomers(q);
  const n = (count: number, one: string, many: string) => count > 0 && `${count} ${count === 1 ? one : many}`;
  return (
    <><Title>Customers</Title>
      <form className="mb-6 flex max-w-xl gap-2"><input className="input" type="search" name="q" defaultValue={q} aria-label="Search customers" placeholder="Name, phone or registration" /><button className="button line">Search</button></form>
      {list.length ? <ul className="border-t border-line">{list.map((c) => <Row key={c.id} href={`/admin/customers/${c.id}`} title={c.name || "No name given"} detail={c.phone} side={<span className="text-[0.975rem] text-muted">{[n(c.cars, "car", "cars"), n(c.bookings, "booking", "bookings"), n(c.enquiries, "enquiry", "enquiries")].filter(Boolean).join(", ")}</span>} />)}</ul> : <Empty>{q ? "Nobody matches that." : "Customers are added when they send an enquiry or book a service."}</Empty>}</>
  );
}
