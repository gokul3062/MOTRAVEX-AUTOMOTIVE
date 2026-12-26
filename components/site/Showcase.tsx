"use client";
import { MotionConfig, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Photo } from "@/components/Photo";
import { cn } from "@/lib/cn";
import { Odometer } from "./Odometer";
import { Wipe } from "./Wipe";

export type ShowcaseCar = { slug: string; name: string; make: string; model: string; variant: string; file: string; price: string; specs: [string, string][] };
const SECONDS = 6;

/** The featured cars. They change by themselves, by swipe or by name; the page itself scrolls past freely. */
export function Showcase({ cars }: { cars: ShowcaseCar[] }) {
  const [{ at, from }, setAt] = useState<{ at: number; from: 1 | -1 }>({ at: 0, from: 1 });
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const [seen, setSeen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const go = (to: number) => setAt((now) => ({ at: (to + cars.length) % cars.length, from: to < now.at ? -1 : 1 }));

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
    const view = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.75 });
    view.observe(root.current!);
    return () => view.disconnect();
  }, []);
  useEffect(() => {
    if (!playing || held || !seen || cars.length < 2) return;
    const next = setTimeout(() => setAt((now) => ({ at: (now.at + 1) % cars.length, from: 1 })), SECONDS * 1000);
    return () => clearTimeout(next);
  }, [playing, held, seen, at, cars.length]);

  const c = cars[at];
  return (
    <MotionConfig reducedMotion="user">
      <motion.div ref={root} role="group" aria-roledescription="carousel" aria-label="Featured cars" onPanEnd={(_, { offset }) => { if (Math.abs(offset.x) > 60 && Math.abs(offset.x) > Math.abs(offset.y)) go(at + (offset.x < 0 ? 1 : -1)); }}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)} className="fill relative touch-pan-y select-none overflow-clip bg-obsidian lg:h-svh lg:min-h-[40rem]">
        <div className="relative aspect-[4/4.4] overflow-clip lg:absolute lg:inset-0 lg:aspect-auto">
          <div className="fill-photo absolute inset-0"><Wipe id={at} from={from}><Photo file={c.file} alt={`${c.name} ${c.variant}`} sizes="100vw" className="pointer-events-none object-[50%_60%]" /></Wipe></div>
          <div className="pointer-events-none absolute inset-0 z-[2] bg-linear-to-t from-obsidian via-transparent via-45% to-obsidian/30 lg:from-obsidian/95 lg:via-obsidian/20" />
        </div>
        <div className="wrap relative z-[3] -mt-16 flex flex-col gap-8 pb-10 lg:absolute lg:inset-x-0 lg:bottom-0 lg:mt-0 lg:gap-10 lg:pb-10">
          <div key={at} className="rise-now flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
            <div><h2 className="display text-[clamp(2.125rem,5vw,5.5rem)]"><Link href={`/cars/${c.slug}`} draggable={false}><span className="whitespace-nowrap">{c.make}</span> {c.model}</Link></h2><p className="mt-1 text-lg text-stone">{c.variant}</p></div>
            <dl className="grid grid-cols-2 gap-x-8 gap-y-4 lg:flex lg:gap-12" style={{ "--i": 1 } as React.CSSProperties}>{[...c.specs, ["Price", c.price] as const].map(([k, v]) => <div key={k}><dt className="text-[0.9375rem] text-stone">{k}</dt><dd className="heading text-xl lg:whitespace-nowrap lg:text-2xl"><Odometer value={v} /></dd></div>)}</dl>
          </div>
          <div className="flex items-center gap-3 sm:gap-4">
            {cars.map((x, i) => (
              <button key={x.slug} type="button" onClick={() => go(i)} aria-label={`Show the ${x.name}`} aria-current={i === at ? "true" : undefined}
                className={cn("cut relative h-14 grow overflow-hidden border transition-[border-color,opacity] duration-500 [--cut:0.9rem] sm:h-20 sm:max-w-60", i === at ? "border-champagne-light" : "border-transparent opacity-55 hover:opacity-100")}>
                <Photo file={x.file} alt="" sizes="288px" className="object-[50%_60%]" />
              </button>
            ))}
            <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? "Stop changing cars" : "Change cars by themselves"} className="grid size-11 shrink-0 place-items-center transition-colors hover:text-champagne-light"><svg width="14" height="16" viewBox="0 0 14 16" fill="currentColor" aria-hidden>{playing ? <path d="M1 0h4v16H1zM9 0h4v16H9z" /> : <path d="M1 0l13 8-13 8z" />}</svg></button>
            <Link href={`/cars/${c.slug}`} className="button ml-auto max-sm:hidden">See this car</Link>
          </div>
          <Link href={`/cars/${c.slug}`} className="button sm:hidden">See this car</Link>
        </div>
      </motion.div>
    </MotionConfig>
  );
}
