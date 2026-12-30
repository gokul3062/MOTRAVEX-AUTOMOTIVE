"use client";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";

const [L, R, TOP, MID, BOTTOM] = [22, 98, 16, 60, 104];
const spots = [[L, TOP], [L, BOTTOM], [R, TOP], [R, BOTTOM]] as const;

/** The way the lever really moves: along its slot, across neutral, then into the next. */
function route(from: number, to: number) {
  const [[ax, ay], [bx, by]] = [spots[from], spots[to]];
  return ax === bx ? { x: [ax, bx], y: [ay, by] } : { x: [ax, ax, bx, bx], y: [ay, MID, MID, by] };
}

/**
 * Four steps as the four gears of a manual gearbox. The lever shifts as you move on; earlier gears can be
 * selected again. `was` is the step before this one.
 */
export function GearGate({ titles, at, was, onPick }: { titles: string[]; at: number; was: number; onPick: (i: number) => void }) {
  const { x, y } = route(was, at);
  const spring = { duration: x.length > 2 ? 0.75 : 0.45, ease: [0.5, 0, 0.2, 1] as const };
  const label = (i: number) => (
    <button key={i} type="button" disabled={i >= at} onClick={() => onPick(i)} aria-current={i === at ? "step" : undefined}
      className={cn("group flex min-h-11 items-center gap-2 leading-tight xs:gap-3 transition-colors duration-500 disabled:cursor-default", i % 4 < 2 ? "flex-row-reverse justify-start text-right" : "text-left", i === at ? "text-fg" : i < at ? "text-accent hover:text-fg" : "text-muted")}>
      <span className={cn("display figures text-3xl transition-[scale] duration-500 ease-glide sm:text-4xl", i === at && "scale-110 text-accent")}>{i + 1}</span>
      <span className={cn("text-[0.875rem] xs:text-[0.9375rem] sm:text-lg", i === at && "font-semibold")}>{titles[i]}</span>
    </button>
  );
  return (
    <div role="group" aria-label={`Step ${at + 1} of ${titles.length}`} className="cut mb-10 border border-line bg-graphite [--cut:1.75rem]">
      <div className="mx-auto grid max-w-2xl grid-cols-[1fr_auto_1fr] items-center gap-x-2 px-2.5 py-5 xs:gap-x-3 xs:px-3 sm:gap-x-7 sm:px-8 sm:py-7">
        <div className="flex h-full flex-col justify-between">{[0, 1].map(label)}</div>
        <svg viewBox="0 0 120 120" className="w-20 max-[22rem]:w-14 xs:w-24 sm:w-36" aria-hidden>
          <path d={`M${L} ${TOP}V${BOTTOM}M${R} ${TOP}V${BOTTOM}M${L} ${MID}H${R}`} fill="none" stroke="var(--color-obsidian)" strokeWidth="17" strokeLinecap="square" />
          <path d={`M${L} ${TOP}V${BOTTOM}M${R} ${TOP}V${BOTTOM}M${L} ${MID}H${R}`} fill="none" stroke="var(--edge)" strokeWidth="1.5" />
          {spots.map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="3" fill={i <= at ? "var(--accent)" : "var(--edge)"} className="transition-[fill] duration-500" />)}
          <motion.g initial={false} animate={{ x, y }} transition={spring}>
            <path d="M-13 -13H13V6L6 13H-13Z" fill="var(--color-obsidian)" stroke="var(--accent)" strokeWidth="2" />
            <path d="M-6 -6H6V3L3 6H-6Z" fill="var(--accent)" />
          </motion.g>
        </svg>
        <div className="flex h-full flex-col justify-between">{[2, 3].map(label)}</div>
      </div>
    </div>
  );
}
