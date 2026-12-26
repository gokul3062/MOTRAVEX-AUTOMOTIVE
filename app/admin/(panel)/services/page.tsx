import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Row, Title } from "@/components/admin/ui";
import { Photo } from "@/components/Photo";
import { priceText } from "@/lib/format";
import { allServices } from "@/lib/services";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Services" };
export default async function Services() {
  await requireStaff();
  return (
    <><Title action={<Link href="/admin/services/new" className="button small">Add a service</Link>}>Services</Title>
      <ul className="border-t border-line">{(await allServices()).map((s) => <Row key={s.id} href={`/admin/services/${s.id}`} lead={<span className="relative block h-14 w-20 shrink-0 overflow-hidden bg-line">{s.image && <Photo file={s.image} alt="" sizes="80px" />}</span>} title={s.name} detail={[s.duration || "no duration set", s.price_from !== null ? `from ${priceText(s.price_from)}` : "no price set", s.at_home && "also at home"].filter(Boolean).join(", ")} side={<Badge status={s.published ? "available" : "hidden"}>{s.published ? "On site" : "Hidden"}</Badge>} />)}</ul></>
  );
}
