"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { day } from "@/lib/format";

const papers = { insurance: "Insurance", puc: "PUC certificate", service: "Service" } as const;
type Paper = keyof typeof papers;
type Car = { id: string; make: string; model: string; registration: string } & Record<Paper, string>;
const KEY = "mx_own";
const FULL = 365;

const daysTo = (iso: string) => Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${new Date().toLocaleDateString("en-CA")}T00:00:00Z`)) / 864e5);

/** A calendar file with alarms two weeks, three days and on the morning before. Works with every phone and computer calendar. */
function calendar(car: Car) {
  const plain = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\s+/g, " ");
  const alarm = (before: string) => `BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:Reminder\r\nTRIGGER:${before}\r\nEND:VALARM`;
  const events = (Object.keys(papers) as Paper[]).filter((p) => car[p]).map((p) => {
    const title = plain(`${papers[p]} due: ${car.make} ${car.model} ${car.registration}`.trim());
    const now = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
    return `BEGIN:VEVENT\r\nUID:${car.id}-${p}@motravex\r\nDTSTAMP:${now}\r\nDTSTART;VALUE=DATE:${car[p].replaceAll("-", "")}\r\nSUMMARY:${title}\r\n${["-P14D", "-P3D", "PT9H"].map(alarm).join("\r\n")}\r\nEND:VEVENT`;
  });
  const url = URL.createObjectURL(new Blob([`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//MOTRAVEX//Garage//EN\r\n${events.join("\r\n")}\r\nEND:VCALENDAR\r\n`], { type: "text/calendar" }));
  Object.assign(document.createElement("a"), { href: url, download: `${car.make}-${car.model}.ics`.replace(/\s+/g, "-") }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** An instrument dial: a full sweep is a year left, empty is due today. */
function Dial({ label, date }: { label: string; date: string }) {
  const left = date ? daysTo(date) : null;
  const [sweep, setSweep] = useState(0);
  useEffect(() => { const t = setTimeout(() => setSweep(left === null ? 0 : Math.max(0, Math.min(1, left / FULL))), 100); return () => clearTimeout(t); }, [left]);
  const soon = left !== null && left <= 15;
  const arc = "M 26.6 101.4 A 53 53 0 1 1 101.4 101.4";
  return (
    <figure className="text-center">
      <div className="relative mx-auto max-w-44">
        <svg viewBox="0 0 128 112" className="w-full" aria-hidden fill="none">
          <path d={arc} pathLength="100" stroke="var(--edge)" strokeWidth="9" strokeDasharray="0.6 3.4" />
          <path d={arc} pathLength="100" stroke={soon ? "var(--danger)" : "var(--accent)"} strokeWidth="3" strokeDasharray={`${sweep * 100} 100`} className="transition-[stroke-dasharray] duration-[1400ms] ease-glide" />
        </svg>
        <p className="absolute inset-0 grid place-content-center pt-2"><strong className={cn("display text-3xl lg:text-4xl", soon && "text-danger")}>{left === null ? "–" : Math.abs(left)}</strong><span className="text-[0.875rem] text-muted">{left === null ? "no date" : left < 0 ? "days late" : left === 1 ? "day left" : "days left"}</span></p>
      </div>
      <figcaption className="mt-1 font-semibold">{label}<span className="figures block text-[0.9375rem] font-normal text-muted">{date ? day(date) : "Add it below"}</span></figcaption>
    </figure>
  );
}

/** The visitor's own cars and their dates. Kept in this browser only; nothing is sent to us. */
export function OwnCars() {
  const [cars, setCars] = useState<Car[]>();
  const [editing, setEditing] = useState<string | null>(null);
  useEffect(() => { try { const c = JSON.parse(localStorage.getItem(KEY) ?? "[]"); setCars(Array.isArray(c) ? c : []); } catch { setCars([]); } }, []);
  const save = (next: Car[]) => { setCars(next); localStorage.setItem(KEY, JSON.stringify(next)); };
  if (!cars) return <div className="min-h-64" />;
  const form = (car?: Car) => (
    <form className="animate-panel grid gap-5 border-t border-line pt-7 sm:grid-cols-3" onSubmit={(e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.currentTarget)) as Omit<Car, "id">;
      save(car ? cars.map((c) => (c.id === car.id ? { ...f, id: c.id } : c)) : [...cars, { ...f, id: crypto.randomUUID() }]);
      setEditing(null);
    }}>
      {([["make", "Brand", true], ["model", "Model", true], ["registration", "Registration number", false]] as const).map(([n, l, must]) => <div key={n} className="field"><label htmlFor={`own-${n}`}>{l}</label><input id={`own-${n}`} name={n} required={must} maxLength={40} defaultValue={car?.[n]} autoComplete="off" className="input" /></div>)}
      {(Object.keys(papers) as Paper[]).map((p) => <div key={p} className="field"><label htmlFor={`own-${p}`}>{p === "service" ? "Next service on" : `${papers[p]} until`}</label><input id={`own-${p}`} name={p} type="date" defaultValue={car?.[p]} className="input" /></div>)}
      <div className="flex flex-wrap items-center gap-6 sm:col-span-3"><button className="button">Save</button><button type="button" className="link" onClick={() => setEditing(null)}>Cancel</button></div>
    </form>
  );
  return (
    <div className="grid gap-6">
      {cars.map((c) => (
        <article key={c.id} className="cut bg-graphite p-6 [--cut:2rem] lg:p-10">
          <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2"><h3 className="heading text-2xl lg:text-3xl">{c.make} {c.model}<span className="figures ml-4 text-lg font-normal uppercase text-muted">{c.registration}</span></h3>
            <div className="flex gap-6"><button type="button" className="font-semibold hover:text-accent" onClick={() => setEditing(editing === c.id ? null : c.id)}>Change</button><button type="button" className="font-semibold text-muted hover:text-accent" onClick={() => { if (confirm(`Remove the ${c.make} ${c.model} from this page?`)) save(cars.filter((x) => x.id !== c.id)); }}>Remove</button></div></div>
          {editing === c.id ? <div className="mt-7">{form(c)}</div> : <>
            <div className="my-8 grid grid-cols-3 gap-3 sm:gap-10">{(Object.keys(papers) as Paper[]).map((p) => <Dial key={p} label={papers[p]} date={c[p]} />)}</div>
            <div className="flex flex-wrap gap-3"><Link href={`/book?${new URLSearchParams({ make: c.make, model: c.model, registration: c.registration })}`} className="button small">Book its service</Link>{(c.insurance || c.puc || c.service) && <button type="button" className="button line small" onClick={() => calendar(c)}>Add the dates to my calendar</button>}</div>
          </>}
        </article>
      ))}
      {editing === "new" ? <div className="cut bg-graphite p-6 [--cut:2rem] lg:p-10"><h3 className="heading mb-6 text-2xl">Your car</h3>{form()}</div>
        : <button type="button" onClick={() => setEditing("new")} className="cut group flex min-h-28 items-center justify-between gap-6 border border-dashed border-edge px-6 text-left transition-colors [--cut:2rem] hover:border-accent lg:px-10"><span><span className="heading block text-xl group-hover:text-accent">{cars.length ? "Add another car" : "Add the car you drive"}</span><span className="text-muted">See how long its insurance, PUC and service have left, and get reminded in your own calendar.</span></span><span aria-hidden className="text-4xl font-light text-accent transition-transform duration-500 group-hover:rotate-90">+</span></button>}
    </div>
  );
}
