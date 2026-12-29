"use client";
import { useEffect, useState } from "react";
import { ActionForm, ContactFields, Input, Problem, Select, Textarea } from "@/components/form";
import { SlotPicker } from "@/components/SlotPicker";
import { LocationPin } from "@/components/site/LocationPin";
import { Steps } from "@/components/site/Steps";
import { PARKING } from "@/lib/options";
import { bookService } from "../actions";

type Props = {
  services: { id: number; name: string; summary: string; at_home: boolean }[]; chosen?: number; home: boolean; pincode: string;
  car?: { make: string; model: string; year?: number; registration: string; km?: number }; days: string[]; slots: string[];
};

export function BookingForm({ services, chosen, home: startHome, pincode, car, days, slots }: Props) {
  const canVisit = services.some((s) => s.at_home);
  const [home, setHome] = useState(startHome && canVisit);
  const [service, setService] = useState(chosen);
  const [mine, setMine] = useState<NonNullable<Props["car"]>[]>([]);
  const [filled, setFilled] = useState(car);
  // Cars kept in "My garage" on this device fill the form with one press.
  useEffect(() => { try { const c = JSON.parse(localStorage.getItem("mx_own") ?? "[]"); if (Array.isArray(c)) { setMine(c); if (!car && c.length === 1) setFilled(c[0]); } } catch { /* None kept. */ } }, [car]);
  const offered = services.filter((s) => !home || s.at_home);
  const go = (toHome: boolean) => { setHome(toHome); if (toHome && !services.find((s) => s.id === service)?.at_home) setService(undefined); };
  return (
    <ActionForm action={bookService}>
      <Steps start={chosen ? 1 : 0} submit={home ? "Request a visit" : "Request booking"} steps={[
        { title: "Service", content: (
          <div className="grid gap-9">
            {canVisit && (
              <fieldset><legend className="label mb-2 font-semibold">Where should we work on it?</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {([[false, "workshop", "Bring it to us", "Every service, with a lift and the full workshop.", "M2 26V11L20 3l18 8v15M9 26V15h22v11M9 20h22"], [true, "home", "We come to you", "Lighter work, where your car is parked.", "M2 20V9h17l5 6h10l4 4v5h-4M12 24h12M2 20v4h2M4 24a4 4 0 1 0 8 0 4 4 0 1 0-8 0M24 24a4 4 0 1 0 8 0 4 4 0 1 0-8 0"]] as const).map(([v, value, title, note, icon]) => (
                    <label key={value} className="choice"><input type="radio" name="place" value={value} checked={home === v} onChange={() => go(v)} />
                      <span className="h-full !flex-row !items-center !justify-start gap-5 !p-5"><svg viewBox="0 0 40 30" className="h-10 w-auto shrink-0 text-accent" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d={icon} /></svg><span><strong className="heading block text-xl">{title}</strong><small className="text-[0.9375rem] opacity-80">{note}</small></span></span></label>
                  ))}
                </div>
              </fieldset>
            )}
            <fieldset><legend className="label mb-2 font-semibold">What does it need?</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {offered.map((s) => <label key={s.id} className="choice"><input type="radio" name="service" value={s.id} checked={s.id === service} onChange={() => setService(s.id)} required /><span className="h-full !justify-start"><strong className="font-semibold">{s.name}</strong><small className="mt-0.5 text-[0.9375rem] leading-snug opacity-80">{s.summary}</small></span></label>)}
              </div><Problem name="service" />
            </fieldset>
          </div>) },
        { title: "Your car", content: (
          <div key={`${filled?.make}${filled?.model}${filled?.registration}`} className="grid gap-5 sm:grid-cols-2">
            {mine.length > 0 && <div className="flex flex-wrap items-center gap-2 sm:col-span-2"><span className="mr-2 text-muted">From your garage</span>{mine.map((c, i) => <button key={i} type="button" onClick={() => setFilled(c)} className="cut border border-edge px-4 py-2 font-semibold transition-colors [--cut:0.6rem] hover:border-accent hover:text-accent">{c.make} {c.model}</button>)}</div>}
            <Input name="make" label="Brand" defaultValue={filled?.make} autoComplete="off" /><Input name="model" label="Model" defaultValue={filled?.model} autoComplete="off" />
            <Input name="year" label="Year" inputMode="numeric" defaultValue={filled?.year} optional /><Input name="km" label="Kilometres" inputMode="numeric" defaultValue={filled?.km} optional />
            <Input name="registration" label="Registration number" defaultValue={filled?.registration} autoComplete="off" optional />
            <Textarea name="message" label="What should we look at?" hint="Sounds, warning lights, or anything you've noticed." optional wide />
          </div>) },
        { title: home ? "Place and time" : "Day and time", content: (
          <div className="grid min-w-0 gap-9">
            {home && <div className="grid gap-5 sm:grid-cols-2"><LocationPin /><Textarea name="address" label="Where is the car?" hint="Flat or house, street, area and a landmark." rows={3} autoComplete="street-address" wide /><Input name="pincode" label="PIN code" defaultValue={pincode} inputMode="numeric" maxLength={6} pattern="[1-9][0-9]{5}" autoComplete="postal-code" /><Select name="parking" label="Parked in" options={PARKING} /></div>}
            <SlotPicker key={String(home)} kind={home ? "home" : "service"} days={days} slots={slots} />
          </div>) },
        { title: "Your details", content: <div className="grid gap-5"><ContactFields />{home && <p className="text-muted">We&rsquo;ll call to confirm that we cover your area and what the visit costs. Nothing is fixed until then.</p>}</div> },
      ]} />
    </ActionForm>
  );
}
