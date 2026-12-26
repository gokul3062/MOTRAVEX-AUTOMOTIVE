"use client";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useId, useState, useTransition } from "react";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { BodyIcon } from "@/components/site/BodyIcon";
import { Odometer } from "@/components/site/Odometer";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/cn";
import { km, readRupees, readWhole, shortRupees } from "@/lib/format";
import { BODIES, FUELS, optionsOf, PRICE_BANDS, SORTS, STATES, TRANSMISSIONS } from "@/lib/options";

type Values = Record<string, string>;
type Stock = { make: string; model: string; body: string; fuel: string; transmission: string; state: string; owners: string | null; n: number }[];
type Facet = "body" | "fuel" | "transmission" | "state" | "owners";
type Range = { price: number; from: number; to: number; km: number };
export type FilterProps = { values: Values; stock: Stock; range: Range };
const Ctx = createContext<{ busy: boolean; go: (v: Values) => void }>({ busy: false, go: () => {} });

/** Keeps the filters in the address, so a search can be shared or returned to. */
export function Browse({ children }: { children: React.ReactNode }) {
  const [busy, start] = useTransition();
  const router = useRouter();
  const path = usePathname();
  const go = (v: Values) => {
    const q = new URLSearchParams(Object.entries(v).filter(([, x]) => x)).toString();
    start(() => router.replace(q ? `${path}?${q}` : path, { scroll: false }));
  };
  return <Ctx value={{ busy, go }}>{children}</Ctx>;
}

export function Results({ children }: { children: React.ReactNode }) {
  const { busy } = useContext(Ctx);
  return <div aria-busy={busy} className={cn("transition-opacity duration-200", busy && "opacity-50")}>{children}</div>;
}

type ScaleProps = { label: string; min: number; max: number; step: number; value: number[]; show: (n: number) => string; read: (text: string) => number | null; example: string; onCommit: (v: number[]) => void };

/** Drag the handles, or type exact figures. Filters when a handle is let go, or on Enter. At either end the limit is off. */
function Scale({ label, min, max, step, value, show, read, example, onCommit }: ScaleProps) {
  const id = useId();
  const [now, setNow] = useState(value);
  const [wrong, setWrong] = useState<number>();
  const two = now.length > 1;
  const ends = two ? [min, max] : [max];
  function typed(i: number, box: HTMLInputElement) {
    const n = box.value.trim() ? read(box.value) : ends[i];
    if (n === null) return setWrong(i);
    setWrong(undefined);
    const next = now.map((v, k) => (k === i ? Math.min(max, Math.max(min, n)) : v)).sort((a, b) => a - b);
    // Shows the figure the way it was understood.
    box.value = next[i] === ends[i] ? "" : show(next[i]);
    if (next.join() !== value.join()) { setNow(next); onCommit(next); }
  }
  return (
    <fieldset>
      <legend className="text-[0.9375rem] font-semibold">{label}</legend>
      <Slider min={min} max={max} step={step} value={now} onValueChange={(v) => { setNow(v); setWrong(undefined); }} onValueCommit={onCommit} labels={two ? [`${label} from`, `${label} to`] : [`${label}, at most`]} valueText={show} />
      <div className="grid gap-1.5">
        {now.map((n, i) => (
          <label key={`${i}-${n}`} className="relative block">
            <span className="pointer-events-none absolute inset-y-0 left-2.5 z-10 flex items-center text-[0.875rem] text-muted">{two && i === 0 ? "From" : "Up to"}</span>
            <input defaultValue={n === ends[i] ? "" : show(n)} placeholder="Any" autoComplete="off" inputMode={read === readWhole ? "numeric" : "text"} enterKeyHint="search" aria-invalid={wrong === i || undefined} aria-describedby={wrong === i ? id : undefined}
              onFocus={(e) => e.target.select()} onBlur={(e) => typed(i, e.target)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); typed(i, e.currentTarget); } }} className="input figures !min-h-10 !py-1 !pl-15 !pr-2 !text-[0.9375rem] [--cut:0.5rem]" />
          </label>
        ))}
      </div>
      {wrong !== undefined && <p id={id} role="alert" className="mt-1.5 text-[0.9375rem] text-danger">Try something like {example}.</p>}
    </fieldset>
  );
}

function Fields({ values, stock, range, id }: FilterProps & { id: string }) {
  const { go } = useContext(Ctx);
  const set = (more: Values) => go({ ...values, ...more });
  const count = (key: "make" | "model", rows: Stock) => [...Map.groupBy(rows, (r) => r[key])].map(([value, r]) => ({ value, label: value, note: String(r.reduce((a, x) => a + x.n, 0)) })).sort((a, b) => a.label.localeCompare(b.label));
  const howMany = (key: Facet, value: string) => stock.reduce((a, r) => a + (r[key] === value ? r.n : 0), 0);
  /** Several may be chosen at once. Only what is really in stock is offered. */
  const chips = (name: Facet, label: string, options: readonly (readonly [string, string])[], icons = false) => {
    const chosen = (values[name] ?? "").split(",").filter(Boolean);
    const offered = options.map(([value, text]) => ({ value, text, n: howMany(name, value) })).filter((o) => o.n > 0 || chosen.includes(o.value));
    return offered.length > 0 && (
      <fieldset><legend className="mb-2 text-[0.9375rem] font-semibold">{label}</legend>
        <div className={icons ? "grid grid-cols-2 gap-1.5" : "flex flex-wrap gap-1.5"}>{offered.map((o) => (
          <label key={o.value} className={cn("choice", !icons && "chip")}><input type="checkbox" checked={chosen.includes(o.value)} onChange={(e) => set({ [name]: (e.target.checked ? [...chosen, o.value] : chosen.filter((c) => c !== o.value)).join(",") })} />
            <span className={icons ? "!px-3 !py-2.5" : "!flex-row !items-center gap-2"}>{icons ? <><span className="mb-1 flex items-start justify-between"><BodyIcon body={o.value} className="w-14 text-accent" /><small className="figures text-[0.875rem] text-muted">{o.n}</small></span>{o.text}</> : <span className="flex items-baseline gap-2">{o.text}<small className="figures text-[0.875rem] text-muted">{o.n}</small></span>}</span></label>))}
        </div>
      </fieldset>
    );
  };
  const same = (o: readonly string[]) => o.map((x) => [x, x] as const);
  const [priceMax, kmMax] = [Math.ceil(range.price / 5e5) * 5e5 || 5e5, Math.ceil(range.km / 5000) * 5000 || 5000];
  const top = Math.max(range.to, range.from + 1);
  const num = (k: string, fallback: number) => Number(values[k]) || fallback;
  const edge = (n: number, off: number) => (n === off ? "" : String(n));
  const inside = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
  return (
    <div className="grid gap-6">
      <div className="field lg:hidden"><label htmlFor={`${id}-make`}>Make</label><Select id={`${id}-make`} placeholder="Every make" value={values.make ?? ""} options={count("make", stock)} onValue={(make) => set({ make, model: "" })} /></div>
      {values.make && <div className="field"><label htmlFor={`${id}-model`}>Model</label><Select id={`${id}-model`} placeholder="Every model" value={values.model ?? ""} options={count("model", stock.filter((s) => s.make === values.make))} onValue={(model) => set({ model })} /></div>}
      {chips("body", "Body", same(BODIES), true)}
      <fieldset><legend className="mb-2 text-[0.9375rem] font-semibold">Budget</legend>
        <div className="flex flex-wrap gap-1.5">{PRICE_BANDS.map(([text, minPrice, maxPrice]) => {
          const on = (values.minPrice ?? "") === minPrice && (values.maxPrice ?? "") === maxPrice;
          return <label key={text} className="choice chip"><input type="checkbox" checked={on} onChange={() => set(on ? { minPrice: "", maxPrice: "" } : { minPrice, maxPrice })} /><span>{text}</span></label>;
        })}</div>
      </fieldset>
      <Scale key={`p${values.minPrice}${values.maxPrice}`} label="Exact price" min={0} max={priceMax} step={5e5} show={shortRupees} read={readRupees} example="75 lakh or 1.5 crore" value={[inside(num("minPrice", 0), 0, priceMax), inside(num("maxPrice", priceMax), 0, priceMax)]} onCommit={([a, b]) => set({ minPrice: edge(a, 0), maxPrice: edge(b, priceMax) })} />
      <Scale key={`y${values.minYear}${values.maxYear}`} label="Year" min={range.from} max={top} step={1} show={String} read={readWhole} example="2020" value={[inside(num("minYear", range.from), range.from, top), inside(num("maxYear", top), range.from, top)]} onCommit={([a, b]) => set({ minYear: edge(a, range.from), maxYear: edge(b, top) })} />
      <Scale key={`k${values.maxKm}`} label="Kilometres" min={0} max={kmMax} step={5000} show={km} read={readWhole} example="30,000" value={[inside(num("maxKm", kmMax), 0, kmMax)]} onCommit={([n]) => set({ maxKm: edge(n, kmMax) })} />
      {chips("owners", "Owner", [["1", "1st owner"], ["2", "2nd owner"], ["3", "3rd or more"]])}
      {chips("fuel", "Fuel", same(FUELS))}
      {chips("transmission", "Gearbox", same(TRANSMISSIONS))}
      {chips("state", "Registered in", Object.entries(STATES))}
    </div>
  );
}

/** Every make on sale, one press away. */
export function BrandBar({ values, stock }: FilterProps) {
  const { go } = useContext(Ctx);
  const makes = [...Map.groupBy(stock, (s) => s.make)].map(([make, rows]) => ({ make, n: rows.reduce((a, r) => a + r.n, 0) })).sort((a, b) => b.n - a.n || a.make.localeCompare(b.make));
  const tab = (make: string, label: string, n: number) => (
    <button key={label} type="button" aria-pressed={(values.make ?? "") === make} onClick={() => go({ ...values, make, model: "" })} className="cut group flex shrink-0 items-baseline gap-1.5 px-3.5 py-2 text-[0.975rem] font-medium text-muted transition-colors duration-300 [--cut:0.6rem] hover:text-fg aria-pressed:bg-accent aria-pressed:text-obsidian">
      {label}<span className="figures text-[0.875rem] font-normal group-aria-pressed:opacity-70">{n}</span>
    </button>
  );
  return <div role="group" aria-label="Choose a make" className="mb-7 flex gap-0.5 overflow-x-auto overflow-y-hidden bg-graphite p-1 [scrollbar-width:none]">{tab("", "All cars", makes.reduce((a, m) => a + m.n, 0))}{makes.map((m) => tab(m.make, m.make, m.n))}</div>;
}

export function FilterRail(props: FilterProps) {
  return <div className="hidden lg:block"><h2 className="sr-only">Filters</h2><Fields {...props} id="rail" /></div>;
}

export function Toolbar({ count, ...props }: FilterProps & { count: number }) {
  const { values } = props;
  const { go } = useContext(Ctx);
  const active = Object.keys(values).filter((k) => k !== "sort").length;
  const clear = () => go(values.sort ? { sort: values.sort } : {});
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <p className="text-lg" role="status"><strong className="heading mr-1 text-2xl text-accent"><Odometer value={String(count)} /></strong> {count === 1 ? "car" : "cars"}{active > 0 && <button type="button" className="link ml-5 text-base" onClick={clear}>Clear filters</button>}</p>
      <div className="flex w-full items-center gap-3 sm:w-auto">
        <Dialog>
          <DialogTrigger className="button line grow lg:hidden">Filters{active > 0 && ` (${active})`}</DialogTrigger>
          <DialogContent title="Filters" className="on-dark bg-obsidian">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-obsidian px-5 py-4"><p className="heading text-xl">Filters</p><DialogClose className="-mr-3 px-3 py-2 font-semibold">Close</DialogClose></div>
            <div className="px-5 pb-32 pt-6"><Fields {...props} id="sheet" /></div>
            <div className="fixed inset-x-0 bottom-0 flex gap-3 border-t border-line bg-obsidian p-4"><button type="button" className="button line" onClick={clear}>Clear</button><DialogClose className="button grow">Show {count} {count === 1 ? "car" : "cars"}</DialogClose></div>
          </DialogContent>
        </Dialog>
        <Select aria-label="Sort by" className="!min-h-11 !py-2 sm:w-52" value={values.sort ?? "newest"} options={optionsOf(SORTS)} onValue={(v) => go({ ...values, sort: v === "newest" ? "" : v })} />
      </div>
    </div>
  );
}
