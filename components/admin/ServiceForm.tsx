import { saveService } from "@/app/admin/actions";
import { ActionForm, Check, Input, Submit, Textarea } from "@/components/form";
import type { Service } from "@/lib/services";
import { PhotoField } from "./PhotoField";

export function ServiceForm({ s }: { s?: Service }) {
  return (
    <ActionForm action={saveService.bind(null, s?.id ?? null)} className="gap-8">
      <div className="grid gap-5 sm:grid-cols-2"><Input name="name" label="Name" defaultValue={s?.name} /><Input name="summary" label="One-line summary" defaultValue={s?.summary} /><Textarea name="description" label="Description" defaultValue={s?.description} rows={5} optional wide /><Textarea name="includes" label="What's included" hint="One item per line." defaultValue={s?.includes.join("\n")} rows={7} optional wide />
        <Input name="duration" label="Time needed" hint="For example: Half a day." defaultValue={s?.duration} optional /><Input name="price_from" label="Price from, in rupees" hint="Leave blank until you're sure." defaultValue={s?.price_from ?? ""} inputMode="numeric" optional /><Input name="position" label="Order in the list" defaultValue={s?.position ?? 0} inputMode="numeric" optional /></div>
      <div className="grid gap-5 border-t border-rule pt-6 sm:grid-cols-3"><PhotoField name="image" label="Main photo" file={s?.image} /><PhotoField name="before_image" label="Before" file={s?.before_image} /><PhotoField name="after_image" label="After" file={s?.after_image} /></div>
      <Check name="at_home" label="We can do this at the customer's home" defaultChecked={s?.at_home} /><Check name="published" label="Show on the website" defaultChecked={s?.published ?? true} /><Submit className="justify-self-start" pendingText="Saving…">Save service</Submit>
    </ActionForm>
  );
}
