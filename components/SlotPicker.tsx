"use client";
import { useEffect, useRef, useState } from "react";
import { Problem } from "@/components/form";
import { clock, day } from "@/lib/format";

/** A day and a time, with times already taken switched off. The server checks again when the form is sent. */
export function SlotPicker({ kind, vehicleId, days, slots, initial }: { kind: "service" | "home" | "viewing"; vehicleId?: number; days: string[]; slots: string[]; initial?: { date: string; slot: string } }) {
  const [date, setDate] = useState(initial?.date ?? days[0]);
  const [slot, setSlot] = useState(initial?.slot ?? "");
  const [free, setFree] = useState<{ date: string; slots: string[] } | null>(null);
  const strip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stop = new AbortController();
    fetch(`/api/slots?${new URLSearchParams({ kind, date, vehicle: String(vehicleId ?? "") })}`, { signal: stop.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((s: string[]) => { setFree({ date, slots: s }); setSlot((now) => (s.includes(now) || (date === initial?.date && now === initial.slot) ? now : "")); })
      // If availability can't load, every time stays open and the server decides.
      .catch(() => {});
    return () => stop.abort();
  }, [date, kind, vehicleId, initial?.date, initial?.slot]);

  const known = free?.date === date ? free.slots : null;
  const options = initial && !days.includes(initial.date) ? [initial.date, ...days] : days;
  const slide = (d: number) => strip.current?.scrollBy({ left: d * strip.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <div className="grid min-w-0 gap-7">
      <fieldset className="field min-w-0">
        <legend className="sr-only">Preferred day</legend>
        <div className="mb-2 flex items-center justify-between gap-4">
          <p className="label !mb-0">Preferred day<span className="figures ml-3 font-normal text-muted">{day(date)}</span></p>
          <div className="flex gap-1">{([-1, 1] as const).map((d) => <button key={d} type="button" onClick={() => slide(d)} aria-label={d < 0 ? "Earlier days" : "Later days"} className="grid size-10 place-items-center text-muted transition-colors hover:text-accent"><svg width="9" height="14" viewBox="0 0 9 14" fill="none" stroke="currentColor" strokeWidth="1.7" className={d < 0 ? "rotate-180" : ""} aria-hidden><path d="m1.5 1 6 6-6 6" /></svg></button>)}</div>
        </div>
        <div ref={strip} className="-m-1 flex snap-x gap-2 overflow-x-auto p-1 pb-3">
          {options.map((d) => {
            const [week, n, month] = day(d).split(" ");
            return (
              <label key={d} className="choice shrink-0 snap-start text-center">
                <input type="radio" name="date" value={d} checked={d === date} onChange={() => setDate(d)} aria-label={day(d)} />
                <span className="w-[4.5rem] !px-1 !py-2.5" aria-hidden><small className="text-[0.875rem] text-muted">{week}</small><strong className="heading figures text-2xl">{n}</strong><small className="text-[0.875rem] text-muted">{month}</small></span>
              </label>
            );
          })}
        </div>
        <Problem name="date" />
      </fieldset>
      <fieldset className="field">
        <legend className="label">Preferred time</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {slots.map((s) => {
            const taken = !!known && !known.includes(s) && !(date === initial?.date && s === initial.slot);
            return (
              <label key={s} className="choice text-center">
                <input type="radio" name="slot" value={s} required disabled={taken} checked={slot === s} onChange={() => setSlot(s)} />
                <span className="heading figures">{clock(s)}{taken && <small className="text-[0.875rem] font-normal">Taken</small>}</span>
              </label>
            );
          })}
        </div>
        <Problem name="slot" />
      </fieldset>
    </div>
  );
}
