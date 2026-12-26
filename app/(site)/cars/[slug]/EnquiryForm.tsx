"use client";
import { useEffect, useState } from "react";
import { ActionForm, ContactFields, Submit, Textarea } from "@/components/form";
import { SlotPicker } from "@/components/SlotPicker";
import { enquireAboutCar } from "../../actions";

/** One form for a question or a viewing. The buttons further up the page link to #enquire or #viewing. */
export function EnquiryForm({ slug, vehicleId, days, slots, canView }: { slug: string; vehicleId: number; days: string[]; slots: string[]; canView: boolean }) {
  const [viewing, setViewing] = useState(false);
  useEffect(() => {
    const read = () => { if (["#viewing", "#enquire"].includes(location.hash)) setViewing(canView && location.hash === "#viewing"); };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [canView]);
  return (
    <ActionForm action={enquireAboutCar.bind(null, slug)}>
      {canView && (
        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="sr-only">What would you like?</legend>
          <label className="choice"><input type="radio" name="mode" value="question" checked={!viewing} onChange={() => setViewing(false)} /><span className="font-medium">Ask about this car</span></label>
          <label className="choice"><input type="radio" name="mode" value="viewing" checked={viewing} onChange={() => setViewing(true)} /><span className="font-medium">Request a viewing or test drive</span></label>
        </fieldset>
      )}
      {viewing && <SlotPicker kind="viewing" vehicleId={vehicleId} days={days} slots={slots} />}
      <Textarea key={String(viewing)} name="message" label={viewing ? "Anything we should prepare?" : "Your question"} optional={viewing} />
      <ContactFields />
      <Submit className="justify-self-start">{viewing ? "Request this time" : "Send enquiry"}</Submit>
      {viewing && <p className="text-muted">We&rsquo;ll contact you to confirm the time before you travel.</p>}
    </ActionForm>
  );
}
