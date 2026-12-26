"use client";
import { useTransition } from "react";
import { quickVehicle } from "@/app/admin/actions";
import { Select } from "@/components/ui/select";
import { optionsOf, type VehicleStatus, vehicleStatusLabel } from "@/lib/options";

/** Availability and visibility, changed straight from the list. */
export function QuickVehicle({ id, name, status, published }: { id: number; name: string; status: VehicleStatus; published: boolean }) {
  const [busy, start] = useTransition();
  return (
    <div className="flex items-center gap-2" aria-busy={busy}>
      <Select aria-label={`Availability of ${name}`} className="!min-h-11 w-36" disabled={busy} value={status} options={optionsOf(vehicleStatusLabel)} onValue={(v) => start(() => quickVehicle(id, "status", v))} />
      <button type="button" disabled={busy} aria-pressed={published} onClick={() => start(() => quickVehicle(id, "published", !published))} className="button line small w-28">{published ? "Hide" : "Publish"}</button>
    </div>
  );
}
