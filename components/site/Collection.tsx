"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { Photo } from "@/components/Photo";
import { cn } from "@/lib/cn";
import { km, priceText, shortRupees } from "@/lib/format";
import { Odometer } from "./Odometer";
import { CompareButton, SaveButton } from "./SaveButton";
import { Wipe } from "./Wipe";

export type CollectionCar = { id: number; slug: string; make: string; model: string; variant: string; year: number; km: number; price: number | null; power_bhp: number | null; cover: string | null };
const STEP = 5e5;

/** Every make on one side, the car it opens on the other. Narrowing by body or budget belongs to the cars page. */
export function Collection({ cars }: { cars: CollectionCar[] }) {
  const [chosen, setChosen] = useState(cars[0]?.id);
  const car = cars.find((c) => c.id === chosen);
  const makes = [...Map.groupBy(cars, (c) => c.make)].map(([name, of]) => ({ name, of })).sort((a, b) => b.of.length - a.of.length || a.name.localeCompare(b.name));
  const prices = cars.flatMap((c) => c.price ?? []);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-2 lg:mb-8">
        <h2 className="arrive display text-[clamp(2.25rem,4.6vw,4.5rem)]">The collection</h2>
        <p className="figures text-muted lg:pb-2">{cars.length} cars{prices.length > 1 && `, ${shortRupees(Math.min(...prices))} to ${shortRupees(Math.max(...prices))}`}</p>
      </div>

      <Deck cars={cars} makes={makes} />

      <div className="grid grid-cols-[1.9fr_1fr] gap-3 max-lg:hidden">
        <div className="on-dark flex min-w-0 flex-col bg-obsidian">
          <div className="relative aspect-[4/3] overflow-hidden sm:aspect-[16/9] lg:aspect-auto lg:min-h-[30rem] lg:grow">
            {car && <Wipe id={car.id}>{car.cover && <Photo file={car.cover} alt={`${car.make} ${car.model}`} sizes="(min-width: 64rem) 65vw, 100vw" />}</Wipe>}
          </div>
          {car && (
            <div className="grid gap-x-10 gap-y-6 p-5 sm:p-7 xl:grid-cols-[1fr_auto] xl:items-end" aria-live="polite">
              <div className="min-w-0"><h3 className="display text-[clamp(1.75rem,3vw,3rem)]"><Link href={`/cars/${car.slug}`} className="transition-colors hover:text-accent">{car.make} {car.model}</Link></h3><p className="mt-1 text-muted">{car.variant}</p></div>
              <dl className="grid grid-cols-2 gap-x-9 gap-y-4 sm:flex">
                {([["Year", String(car.year)], ["Driven", km(car.km)], ["Power", car.power_bhp ? `${car.power_bhp} bhp` : "–"], ["Price", priceText(car.price)]] as const).map(([k, v]) => <div key={k}><dt className="text-[0.9375rem] text-muted">{k}</dt><dd className={cn("heading whitespace-nowrap text-xl", k === "Price" && "text-accent")}><Odometer value={v} /></dd></div>)}
              </dl>
              <div className="flex flex-wrap items-center gap-x-7 gap-y-4 xl:col-span-2"><Link href={`/cars/${car.slug}`} className="button">See this car</Link><SaveButton id={car.id} name={`${car.make} ${car.model}`} price={car.price} /><CompareButton id={car.id} name={`${car.make} ${car.model}`} /></div>
            </div>
          )}
        </div>

        {/* Makes, with the open one showing its models. */}
        <div className="cut flex min-w-0 flex-col bg-paper [--cut:2.5rem]">
          <ul className="grow">
            {makes.map((m) => {
              const on = m.name === car?.make;
              return (
                <li key={m.name} className={cn("border-b border-line transition-colors duration-500", on && "bg-obsidian text-ivory")}>
                  <button type="button" aria-expanded={on} onClick={() => !on && setChosen(m.of[0].id)} className="group flex w-full items-baseline justify-between gap-4 px-7 py-3.5 text-left">
                    <span className={cn("heading whitespace-nowrap text-2xl transition-[translate] duration-500 ease-glide", !on && "group-hover:translate-x-2")}>{m.name}</span>
                    <span className={cn("figures", on ? "text-champagne-light" : "text-muted")}>{m.of.length}</span>
                  </button>
                  <div inert={!on} className={cn("grid transition-[grid-template-rows,opacity] duration-500 ease-glide", on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}><div className="overflow-hidden"><Models cars={m.of} now={car?.id} pick={setChosen} className="px-7 pb-5" /></div></div>
                </li>
              );
            })}
          </ul>
          <div className="grid gap-3 p-7"><Link href="/cars" className="button">See every car</Link><Link href="/find" className="link justify-self-start">Can&rsquo;t see it? We&rsquo;ll look for it</Link></div>
        </div>
      </div>
    </>
  );
}

function Models({ cars, now, pick, className }: { cars: CollectionCar[]; now?: number; pick: (id: number) => void; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-1.5 text-ivory", className)}>
      {cars.map((c) => <button key={c.id} type="button" aria-pressed={c.id === now} onClick={() => pick(c.id)} className="cut shrink-0 whitespace-nowrap border border-seam px-3.5 py-2 text-[0.975rem] font-medium transition-colors [--cut:0.55rem] hover:border-champagne-light aria-pressed:border-champagne-light aria-pressed:bg-champagne-light aria-pressed:text-obsidian">{c.model} <span className="figures opacity-70">{c.year}</span></button>)}
    </div>
  );
}

const plate = "min-h-12 justify-center border border-edge px-4 aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-ivory";

/** The same on a phone: choose a make, then swipe its cars. The next car always shows at the side. */
function Deck({ cars, makes }: { cars: CollectionCar[]; makes: { name: string; of: CollectionCar[] }[] }) {
  const [make, setMake] = useState("");
  const [at, setAt] = useState(0);
  const row = useRef<HTMLUListElement>(null);
  const shown = make ? cars.filter((c) => c.make === make) : cars;
  const pick = (name: string) => { setMake(name); setAt(0); row.current?.scrollTo({ left: 0, behavior: "instant" }); };
  const onScroll = () => { const el = row.current!; const card = el.firstElementChild as HTMLElement; setAt(Math.min(shown.length - 1, Math.round(el.scrollLeft / (card.offsetWidth + 12)))); };
  return (
    <div className="lg:hidden">
      <div role="group" aria-label="Choose a make" className="relative -mx-5 flex gap-2 overflow-x-auto px-5 pb-4 [scrollbar-width:none]">
        {[{ name: "", of: cars }, ...makes].map((m) => <button key={m.name} type="button" aria-pressed={make === m.name} onClick={() => pick(m.name)} className="flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap border border-edge px-4 font-semibold transition-colors aria-pressed:border-obsidian aria-pressed:bg-obsidian aria-pressed:text-ivory">{m.name || "All"}<span className="figures font-normal opacity-60">{m.of.length}</span></button>)}
      </div>
      <ul key={make} ref={row} onScroll={onScroll} className="relative -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 [scrollbar-width:none]">
        {shown.map((c) => (
          <li key={c.id} className={cn("flex shrink-0 snap-start flex-col bg-paper", shown.length > 1 ? "w-[86%] sm:w-[60%]" : "w-full")}>
            <Link href={`/cars/${c.slug}`} className="block">
              <span className="relative block aspect-[4/3] overflow-hidden bg-line">{c.cover && <Photo file={c.cover} alt={`${c.make} ${c.model}`} sizes="(min-width: 40rem) 60vw, 86vw" />}</span>
              <span className="block px-4 pt-4"><strong className="heading block truncate text-xl">{c.make} {c.model}</strong><span className="block truncate text-muted">{c.variant || "\u00a0"}</span>
                <span className="heading figures mt-3 block text-2xl">{priceText(c.price)}</span><span className="figures mt-1 block">{[c.year, km(c.km), c.power_bhp && `${c.power_bhp} bhp`].filter(Boolean).join(", ")}</span></span>
            </Link>
            <div className="mt-auto grid grid-cols-2 gap-2 p-4"><Link href={`/cars/${c.slug}`} className="button col-span-2">See this car</Link><SaveButton id={c.id} name={`${c.make} ${c.model}`} price={c.price} className={plate} /><CompareButton id={c.id} name={`${c.make} ${c.model}`} className={plate} /></div>
          </li>))}
      </ul>
      <div className="mt-5 flex items-center justify-between gap-4"><p className="figures text-muted" aria-live="polite"><strong className="heading text-xl text-fg">{at + 1}</strong> of {shown.length}</p><Link href={make ? `/cars?make=${encodeURIComponent(make)}` : "/cars"} className="link">{make ? `Every ${make}` : "See them all with filters"}</Link></div>
    </div>
  );
}
