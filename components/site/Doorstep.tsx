"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

/** The quickest way into a home visit: tap the work, type a PIN code. Both are carried into the booking. */
export function QuickVisit({ services }: { services: { slug: string; name: string }[] }) {
  const router = useRouter();
  const [chosen, setChosen] = useState("");
  return (
    <form action="/book" className="mt-8 max-w-xl" onSubmit={(e) => { e.preventDefault(); const pincode = String(new FormData(e.currentTarget).get("pincode") ?? ""); router.push(`/book?${new URLSearchParams({ at: "home", ...(chosen && { service: chosen }), pincode })}`); }}>
      <input type="hidden" name="at" value="home" />
      <fieldset><legend className="mb-2 font-semibold">What does your car need?</legend>
        <div className="flex flex-wrap gap-1.5">{services.map((s) => <label key={s.slug} className="choice chip"><input type="radio" name="service" value={s.slug} checked={chosen === s.slug} onChange={() => setChosen(s.slug)} /><span>{s.name}</span></label>)}</div>
      </fieldset>
      <div className="mt-5 flex gap-2">
        <label className="min-w-0 grow"><span className="sr-only">Your PIN code</span><input name="pincode" required pattern="[1-9][0-9]{5}" title="Six digits" inputMode="numeric" maxLength={6} autoComplete="postal-code" placeholder="Your PIN code" className="input figures" /></label>
        <button className="button shrink-0">Book a visit</button>
      </div>
    </form>
  );
}
