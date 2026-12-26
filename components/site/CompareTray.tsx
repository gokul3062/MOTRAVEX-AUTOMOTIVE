"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Photo } from "@/components/Photo";
import { cn } from "@/lib/cn";
import { priceText } from "@/lib/format";
import { COMPARE, inOrder } from "@/lib/saved";
import { type BriefCar, catalogue } from "./catalogue";
import { useCarList } from "./useCarList";

const FOLDED = "mx_compare_folded";

const Thumb = ({ car }: { car: BriefCar }) => <span className="relative block h-full w-20 shrink-0 overflow-hidden bg-line sm:w-28">{car.cover && <Photo file={car.cover} alt="" sizes="112px" />}</span>;

/** The cars picked so far, along the bottom of the screen. An empty place offers similar cars to put in it. */
export function CompareTray() {
  const { list, toggle, clear } = useCarList(COMPARE);
  const [all, setAll] = useState<BriefCar[]>([]);
  const [adding, setAdding] = useState(false);
  const [folded, setFolded] = useState(false);
  const before = useRef(0);
  const path = usePathname();
  const show = list.length > 0 && (path.startsWith("/cars") || path === "/garage" || path === "/");
  useEffect(() => { if (show && !all.length) catalogue().then((c) => setAll(c.cars), () => {}); }, [show, all.length]);
  useEffect(() => { if (list.length !== 1) setAdding(false); }, [list.length]);
  // Once closed it stays closed, from page to page, until another car is picked.
  useEffect(() => {
    if (before.current > 0 && (list.length > before.current || !list.length)) sessionStorage.removeItem(FOLDED);
    before.current = list.length;
    setFolded(sessionStorage.getItem(FOLDED) === "1");
  }, [list.length]);
  const fold = (on: boolean) => { if (on) sessionStorage.setItem(FOLDED, "1"); else sessionStorage.removeItem(FOLDED); setFolded(on); setAdding(false); };
  if (!show) return null;
  const place = path.startsWith("/cars/") ? "bottom-[4.9rem] lg:bottom-0" : "bottom-[calc(3.9rem+env(safe-area-inset-bottom))] lg:bottom-0";
  if (folded) return (
    <button type="button" onClick={() => fold(false)} className={cn("dock fixed right-0 z-40 flex min-h-11 items-center gap-2.5 bg-champagne-light px-4 font-semibold text-obsidian transition-colors hover:bg-ivory lg:min-h-12 lg:px-5 lg:right-[clamp(1.25rem,4vw,4rem)]", place)}>
      Compare<span className="figures grid h-6 min-w-6 place-items-center bg-obsidian px-1.5 text-[0.9375rem] text-ivory">{list.length}</span>
    </button>
  );
  const picked = inOrder(all, list);
  const first = picked[0];
  const similar = first ? all.filter((c) => !list.some((k) => k.id === c.id)).sort((a, b) => Number(b.body === first.body) - Number(a.body === first.body) || Math.abs((a.price ?? 0) - (first.price ?? 0)) - Math.abs((b.price ?? 0) - (first.price ?? 0))).slice(0, 6) : [];
  const more = 2 - list.length;
  return (
    <section aria-label="Cars to compare" className={cn("on-dark dock fixed inset-x-0 z-40 border-t-2 border-accent bg-graphite shadow-[0_-24px_60px_-20px_rgb(0_0_0/0.9)]", place)}>
      {adding && similar.length > 0 && (
        <div className="animate-open border-b border-line"><div className="wrap py-4"><p className="mb-3 font-semibold">Close to the {first.name}</p>
          <ul className="flex gap-2 overflow-x-auto pb-1">{similar.map((c) => <li key={c.id} className="shrink-0"><button type="button" onClick={() => toggle({ id: c.id, price: null })} className="flex h-16 items-center gap-3 border border-edge pr-4 text-left transition-colors hover:border-accent"><Thumb car={c} /><span><span className="block font-semibold">{c.name}</span><span className="figures text-[0.9375rem] text-muted">{priceText(c.price)}</span></span></button></li>)}</ul></div></div>
      )}
      <div className="wrap flex flex-wrap items-center gap-x-6 gap-y-3 py-3 lg:flex-nowrap lg:py-4">
        <div className="flex w-full items-baseline justify-between gap-4 lg:w-auto lg:shrink-0 lg:flex-col lg:gap-0"><p className="heading text-lg" role="status">{more > 0 ? "Pick one more to compare" : `Comparing ${list.length} cars`}</p><span className="flex shrink-0 gap-5 font-semibold text-muted"><button type="button" className="hover:text-fg" onClick={clear}>Remove all</button><button type="button" className="hover:text-fg lg:hidden" onClick={() => fold(true)}>Close</button></span></div>
        <ul className="flex min-w-0 grow gap-2">
          {[0, 1, 2].map((i) => {
            const c = picked[i];
            return (
              <li key={c?.id ?? `empty${i}`} className={cn("h-14 min-w-0 flex-1 sm:h-16", i === 2 && !c && "max-sm:hidden")}>
                {c ? (
                  <div className="animate-panel flex h-full items-center bg-line"><span className="h-full max-sm:hidden"><Thumb car={c} /></span><span className="min-w-0 grow px-3 leading-tight"><span className="block truncate font-semibold">{c.name}</span><span className="figures block truncate text-[0.9375rem] text-muted">{priceText(c.price)}</span></span><button type="button" aria-label={`Take out the ${c.name}`} onClick={() => toggle({ id: c.id, price: null })} className="grid h-full w-10 shrink-0 place-items-center text-xl text-muted hover:text-fg">×</button></div>
                ) : <button type="button" onClick={() => setAdding(!adding)} aria-expanded={adding} className="flex size-full items-center justify-center gap-2 border border-dashed border-edge font-semibold text-muted transition-colors hover:border-accent hover:text-accent"><span aria-hidden className="text-xl leading-none">+</span> Add a car</button>}
              </li>
            );
          })}
        </ul>
        {more <= 0 && <Link href="/compare" className="button max-lg:w-full">Compare side by side</Link>}
        <button type="button" onClick={() => fold(true)} className="flex min-h-11 shrink-0 items-center gap-2 font-semibold transition-colors hover:text-accent max-lg:hidden">Close<svg width="13" height="13" viewBox="0 0 13 13" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="m1 1 11 11M12 1 1 12" /></svg></button>
      </div>
    </section>
  );
}
