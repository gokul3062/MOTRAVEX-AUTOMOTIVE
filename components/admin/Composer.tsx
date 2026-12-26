"use client";
import { useState } from "react";
import { writeMail } from "@/app/admin/actions";
import { ActionForm, Input, Submit, Textarea } from "@/components/form";
import { Select } from "@/components/ui/select";

type Props = { to?: string; name?: string; subject?: string; about?: string; ready: boolean };

/** Writes an email, from a starting text if wanted. Without email set up, it opens the person's own mail app with everything filled in. */
export function Composer({ to = "", name = "", subject = "", about = "", ready }: Props) {
  const hello = `Hello${name ? ` ${name}` : ""},\n\n`, bye = "\n\nMOTRAVEX AUTOMOTIVE";
  const starts: Record<string, string> = {
    "Ask for a good time": "Thank you for your message. When would be a good time to call you?",
    "Confirm a viewing": "Your viewing is confirmed. Please bring your driving licence if you'd like a test drive.",
    "Ask for car photos": "Could you send us a few photos of the car: all four sides, the cabin, and the odometer?",
    "Share a valuation": "We've looked at your car's details. Based on what you've told us, our estimate is ₹ . We'll confirm it once we have seen the car.",
    "Quote for work": "Here is our quote for the work we discussed:\n\n- \n\nReply to this email if you'd like us to go ahead.",
    "Say thank you": "Thank you for choosing us. If anything isn't right with your car, reply here and we'll put it right.",
  };
  const [body, setBody] = useState(hello);
  const [title, setTitle] = useState(subject);
  const [address, setAddress] = useState(to);
  const [start, setStart] = useState("");
  return (
    <ActionForm action={writeMail.bind(null, about)} resetOnSave className="gap-4">
      {!to && <Input name="to" label="To" type="email" value={address} onChange={(e) => setAddress(e.target.value)} />}
      {to && <input type="hidden" name="to" value={to} />}
      <div className="grid gap-4 sm:grid-cols-[1fr_15rem]">
        <Input name="subject" label="Subject" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} />
        <div className="field"><label htmlFor="mail-start">Start from</label><Select id="mail-start" placeholder="A blank message" options={Object.keys(starts)} value={start} onValue={(v) => { setStart(v); setBody(hello + (starts[v] ?? "") + (v ? bye : "")); }} /></div>
      </div>
      <Textarea name="body" label="Message" rows={9} maxLength={10000} value={body} onChange={(e) => setBody(e.target.value)} />
      {ready ? <Submit className="small justify-self-start">Send email</Submit>
        : <div><a className="button small" href={`mailto:${encodeURIComponent(address)}?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`}>Open in my mail app</a><p className="mt-3 text-[0.9375rem] text-muted">Email isn&rsquo;t connected yet, so this opens your own mail app and no copy is kept here. docs/email.md has the steps to connect it.</p></div>}
    </ActionForm>
  );
}
