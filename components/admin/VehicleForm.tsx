import type { ReactNode } from "react";
import { saveVehicle } from "@/app/admin/actions";
import { ActionForm, Check, Input, Select, Submit, Textarea } from "@/components/form";
import { BODIES, DRIVETRAINS, EMISSIONS, FUELS, optionsOf, STATES, TRANSMISSIONS, vehicleStatusLabel } from "@/lib/options";
import type { Vehicle } from "@/lib/vehicles";

const Group = ({ title, children }: { title: string; children: ReactNode }) => <fieldset className="border-t border-rule pt-5"><legend className="sr-only">{title}</legend><p className="heading mb-5 text-xl" aria-hidden>{title}</p><div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{children}</div></fieldset>;

export function VehicleForm({ v }: { v?: Vehicle }) {
  const number = { inputMode: "numeric" as const };
  return (
    <ActionForm action={saveVehicle.bind(null, v?.id ?? null)} className="gap-10">
      <Group title="The car">
        <Input name="make" label="Make" defaultValue={v?.make} placeholder="Audi" /><Input name="model" label="Model" defaultValue={v?.model} placeholder="A7" /><Input name="variant" label="Variant" defaultValue={v?.variant} placeholder="Sportback 55 TFSI quattro" optional />
        <Input name="year" label="Year" defaultValue={v?.year} {...number} /><Input name="km" label="Kilometres" defaultValue={v?.km} {...number} /><Input name="price" label="Price in rupees" defaultValue={v?.price ?? ""} hint="Blank shows Price on request." optional {...number} />
        <Select name="body" label="Body" options={BODIES} defaultValue={v?.body} /><Select name="fuel" label="Fuel" options={FUELS} defaultValue={v?.fuel} /><Select name="transmission" label="Gearbox" options={TRANSMISSIONS} defaultValue={v?.transmission} />
      </Group>
      <Group title="Specification">
        <Input name="engine" label="Engine" defaultValue={v?.engine} optional /><Input name="power_bhp" label="Power, bhp" defaultValue={v?.power_bhp ?? ""} optional {...number} /><Input name="torque_nm" label="Torque, Nm" defaultValue={v?.torque_nm ?? ""} optional {...number} />
        <Select name="drivetrain" label="Drive" placeholder="Not stated" options={DRIVETRAINS.filter(Boolean)} defaultValue={v?.drivetrain} optional /><Input name="seats" label="Seats" defaultValue={v?.seats ?? ""} optional {...number} /><Input name="colour" label="Colour" defaultValue={v?.colour} optional /><Input name="interior" label="Interior" defaultValue={v?.interior} optional />
      </Group>
      <Group title="Papers and condition">
        <p className="text-muted sm:col-span-full">Fill in only what you have on record. Anything blank is shown to buyers as not on record.</p>
        <Select name="state" label="Registered in" placeholder="Not recorded" options={Object.entries(STATES).map(([value, label]) => ({ value, label, note: value }))} defaultValue={v?.state} optional /><Input name="registered" label="Registration date and RTO" defaultValue={v?.registered} placeholder="March 2021, TN 09" optional /><Input name="owners" label="Number of owners so far" hint="1 for a first-owner car." defaultValue={v?.owners ?? ""} optional {...number} /><Input name="insurance_until" label="Insurance until" type="date" defaultValue={v?.insurance_until ?? ""} optional /><Select name="emission" label="Emission standard" placeholder="Not recorded" options={EMISSIONS} defaultValue={v?.emission} optional />
        <Textarea name="overview" label="Overview" defaultValue={v?.overview} optional wide /><Textarea name="condition" label="Condition" defaultValue={v?.condition} optional wide /><Textarea name="inspection" label="Inspection" hint="Who inspected it, when, and what they found." defaultValue={v?.inspection} optional wide /><Textarea name="warranty" label="Warranty" defaultValue={v?.warranty} rows={2} optional wide />
      </Group>
      <Group title="On the website">
        <Select name="status" label="Availability" options={optionsOf(vehicleStatusLabel)} defaultValue={v?.status} />
        <div className="grid content-start gap-3 sm:pt-8"><Check name="published" label="Show on the website" defaultChecked={v?.published ?? false} /><Check name="featured" label="Feature on the homepage" defaultChecked={v?.featured} /></div>
        <div className="sm:pt-8"><Check name="demo" label="Demo listing (labelled as an example, kept out of Google)" defaultChecked={v?.demo} /></div>
      </Group>
      <Submit className="justify-self-start" pendingText="Saving…">{v ? "Save changes" : "Save and add photos"}</Submit>
    </ActionForm>
  );
}
