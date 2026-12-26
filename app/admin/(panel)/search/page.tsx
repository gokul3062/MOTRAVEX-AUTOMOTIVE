import type { Metadata } from "next";
import { Badge, Empty, Panel, Row, Title } from "@/components/admin/ui";
import { listCustomers } from "@/lib/customers";
import { findRequests } from "@/lib/dashboard";
import { km, priceText } from "@/lib/format";
import { vehicleStatusLabel } from "@/lib/options";
import { requireStaff } from "@/lib/staff";
import { allVehicles, vehicleName } from "@/lib/vehicles";

export const metadata: Metadata = { title: "Search" };

export default async function Search({ searchParams }: PageProps<"/admin/search">) {
  await requireStaff();
  const q = String((await searchParams).q ?? "").trim().slice(0, 60);
  const words = q.toLowerCase().split(/\s+/);
  const [customers, requests, all] = q ? await Promise.all([listCustomers(q), findRequests(q), allVehicles()]) : [[], [], []];
  const cars = all.filter((v) => words.every((w) => `${v.make} ${v.model} ${v.variant} ${v.year}`.toLowerCase().includes(w)));
  return (
    <>
      <Title>{q ? `Results for “${q}”` : "Search"}</Title>
      <div className="grid gap-12">
        {requests.length > 0 && <Panel title="Bookings and enquiries"><ul>{requests.map((r) => <Row key={r.ref} href={`/admin/${r.ref.startsWith("MXB") ? "bookings" : "enquiries"}/${r.ref}`} title={r.title} detail={r.name} side={r.ref} />)}</ul></Panel>}
        {customers.length > 0 && <Panel title="Customers"><ul>{customers.slice(0, 20).map((c) => <Row key={c.id} href={`/admin/customers/${c.id}`} title={c.name} detail={c.email} side={c.phone} />)}</ul></Panel>}
        {cars.length > 0 && <Panel title="Cars"><ul>{cars.slice(0, 20).map((v) => <Row key={v.id} href={`/admin/vehicles/${v.id}`} title={vehicleName(v)} detail={`${v.year}, ${km(v.km)}, ${priceText(v.price)}`} side={<Badge status={v.status}>{vehicleStatusLabel[v.status]}</Badge>} />)}</ul></Panel>}
        {!requests.length && !customers.length && !cars.length && <Empty>{q ? "Nothing matches that." : "Search by name, phone, registration, reference or car."}</Empty>}
      </div>
    </>
  );
}
