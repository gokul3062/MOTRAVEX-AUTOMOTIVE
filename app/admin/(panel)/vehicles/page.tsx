import type { Metadata } from "next";
import Link from "next/link";
import { QuickVehicle } from "@/components/admin/QuickVehicle";
import { Empty, Tabs, Title } from "@/components/admin/ui";
import { Photo } from "@/components/Photo";
import { km, priceText } from "@/lib/format";
import { requireStaff } from "@/lib/staff";
import { allVehicles, vehicleName } from "@/lib/vehicles";

export const metadata: Metadata = { title: "Cars" };

export default async function Vehicles({ searchParams }: PageProps<"/admin/vehicles">) {
  await requireStaff();
  const show = String((await searchParams).show ?? "");
  const cars = (await allVehicles()).filter((v) => (show === "hidden" ? !v.published : show ? v.status === show : true));
  return (
    <>
      <Title action={<Link href="/admin/vehicles/new" className="button small">Add a car</Link>}>Cars</Title>
      <Tabs base="/admin/vehicles" name="show" now={show} items={[["", "All"], ["available", "Available"], ["reserved", "Reserved"], ["sold", "Sold"], ["hidden", "Hidden"]]} />
      {cars.length ? <ul className="border-t border-line">{cars.map((v) => (
        <li key={v.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-line py-3">
          <Link href={`/admin/vehicles/${v.id}`} className="group flex min-w-0 grow items-center gap-4">
            <span className="relative block h-16 w-24 shrink-0 overflow-hidden bg-line">{v.cover && <Photo file={v.cover} alt="" sizes="96px" />}</span>
            <span className="min-w-0"><span className="block font-semibold group-hover:text-accent">{vehicleName(v)} <span className="font-normal text-muted">{v.variant}</span></span><span className="figures block text-[0.975rem] text-muted">{[v.year, km(v.km), priceText(v.price), v.featured && "featured", v.demo && "demo", !v.published && "hidden"].filter(Boolean).join(", ")}</span></span>
          </Link>
          <QuickVehicle id={v.id} name={vehicleName(v)} status={v.status} published={v.published} />
        </li>))}</ul> : <Empty>No cars here.</Empty>}
    </>
  );
}
