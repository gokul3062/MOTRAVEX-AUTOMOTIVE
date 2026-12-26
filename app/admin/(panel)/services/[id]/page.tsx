import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ServiceForm } from "@/components/admin/ServiceForm";
import { Panel, Title } from "@/components/admin/ui";
import { ActionForm, Submit } from "@/components/form";
import { serviceById } from "@/lib/services";
import { requireStaff } from "@/lib/staff";
import { removeService } from "../../../actions";

export const metadata: Metadata = { title: "Edit service" };
export default async function EditService({ params }: PageProps<"/admin/services/[id]">) {
  await requireStaff();
  const id = Number((await params).id);
  const s = Number.isInteger(id) ? await serviceById(id) : undefined;
  if (!s) notFound();
  return (
    <><Title back={["/admin/services", "Services"]} action={s.published && <Link href={`/services/${s.slug}`} className="button line small">View on site</Link>}>{s.name}</Title><ServiceForm s={s} />
      <Panel title="Delete this service" className="mt-14"><p className="mb-4 text-muted">Past bookings keep its name. To take it off the site for a while, untick Show on the website instead.</p><ActionForm action={removeService.bind(null, id)}><Submit className="line small justify-self-start" pendingText="Deleting…" confirm={`Delete ${s.name}? This can't be undone.`}>Delete service</Submit></ActionForm></Panel></>
  );
}
