import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MediaManager } from "@/components/admin/MediaManager";
import { Panel, Title } from "@/components/admin/ui";
import { VehicleForm } from "@/components/admin/VehicleForm";
import { ActionForm, Input, Submit } from "@/components/form";
import { today } from "@/lib/dates";
import { day, km } from "@/lib/format";
import { requireStaff } from "@/lib/staff";
import { vehicleById, vehicleHistory, vehicleMedia, vehicleName } from "@/lib/vehicles";
import { dropHistory, removeVehicle, saveHistory } from "../../../actions";

export const metadata: Metadata = { title: "Edit car" };

export default async function EditVehicle({ params, searchParams }: PageProps<"/admin/vehicles/[id]">) {
  await requireStaff();
  const id = Number((await params).id);
  const v = Number.isInteger(id) ? await vehicleById(id) : undefined;
  if (!v) notFound();
  const [media, history] = await Promise.all([vehicleMedia(id), vehicleHistory(id)]);
  const live = v.published && v.status !== "sold";
  return (
    <>
      <Title back={["/admin/vehicles", "Cars"]} action={live && <Link href={`/cars/${v.slug}`} className="button line small">View on site</Link>}>{vehicleName(v)}</Title>
      {(await searchParams).new !== undefined && <p role="status" className="mb-8 border-l-2 border-accent pl-4">Saved. Add photos below{!v.published && ", then tick Show on the website when it's ready"}.</p>}
      <div className="grid gap-14">
        <Panel title="Photos and views"><MediaManager id={id} media={media} /></Panel>
        <VehicleForm key={String(v.updated_at)} v={v} />
        <Panel title="Service history">
          {history.length > 0 && <ul className="mb-6">{history.map((h) => <li key={h.id} className="flex justify-between gap-6 border-b border-line py-3"><span><span className="figures text-muted">{day(h.done_on)}{h.km !== null && `, ${km(h.km)}`}</span><span className="block">{h.work}</span></span><form action={dropHistory.bind(null, id, h.id)}><button className="text-danger underline-offset-4 hover:underline">Delete</button></form></li>)}</ul>}
          <ActionForm action={saveHistory.bind(null, id)} resetOnSave><div className="grid gap-5 sm:grid-cols-[12rem_10rem_1fr]"><Input name="done_on" label="Date" type="date" max={today()} /><Input name="km" label="Kilometres" inputMode="numeric" optional /><Input name="work" label="Work done" /></div><Submit className="line small justify-self-start" pendingText="Adding…">Add record</Submit></ActionForm>
        </Panel>
        <Panel title="Delete this car"><p className="mb-4 text-muted">For a car that was sold, set it to Sold instead, so its record stays. Deleting also removes its photos.</p><ActionForm action={removeVehicle.bind(null, id)}><Submit className="line small justify-self-start" pendingText="Deleting…" confirm={`Delete the ${vehicleName(v)} and all its photos? This can't be undone.`}>Delete car</Submit></ActionForm></Panel>
      </div>
    </>
  );
}
