"use client";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { cn } from "@/lib/cn";
import { shortRupees } from "@/lib/format";

/* Chart colours were checked for contrast and colour-blind safety on this dark surface. */
const GOLD = "#c08a2e";

const nice = (max: number) => { const p = 10 ** Math.floor(Math.log10(Math.max(1, max))); return ([1, 2, 5, 10].find((m) => m * p >= max) ?? 10) * p; };

/** One measure over time. Point at or tab to a column to read it; the same figures are in the table underneath. */
export function Columns({ name, data, money }: { name: string; data: { label: string; short: string; value: number; text?: string }[]; money?: boolean }) {
  const show = (n: number) => (!money ? String(n) : n >= 1e5 ? shortRupees(n) : `₹${Math.round(n / 1000)}k`);
  const [at, setAt] = useState<number | null>(null);
  const top = Math.max(money ? 1e4 : 4, nice(Math.max(...data.map((d) => d.value))));
  const every = Math.ceil(data.length / 6);
  const now = at === null ? null : data[at];
  const text = (d: { value: number; text?: string }) => d.text ?? show(d.value);
  return (
    <figure>
      <div className="relative ml-14 h-52" onPointerLeave={() => setAt(null)}>
        {[0, 0.5, 1].filter((g) => Number.isInteger(top * g)).map((g) => <div key={g} aria-hidden className={cn("absolute inset-x-0 border-t", g ? "border-line" : "border-edge")} style={{ bottom: `${g * 100}%` }}><span className="figures absolute -top-2.5 right-full whitespace-nowrap pr-2.5 text-[0.8125rem] leading-5 text-muted">{show(top * g)}</span></div>)}
        <div className="absolute inset-0 flex">
          {data.map((d, i) => (
            <button key={d.label} type="button" aria-label={`${d.label}: ${text(d)}`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} className="flex h-full min-w-0 flex-1 cursor-default items-end justify-center px-px !outline-none">
              <span className="block w-full max-w-6 rounded-t-[3px] transition-[filter,height] duration-500" style={{ height: `${(d.value / top) * 100}%`, background: GOLD, filter: at === i ? "brightness(1.35)" : undefined }} />
            </button>
          ))}
        </div>
        {now && <p className="pointer-events-none absolute -top-2 z-10 -translate-y-full whitespace-nowrap border border-edge bg-obsidian px-3 py-1.5" style={{ left: `${((at! + 0.5) / data.length) * 100}%`, translate: `${at! < data.length * 0.2 ? "-10%" : at! > data.length * 0.8 ? "-90%" : "-50%"} 0` }}><strong className="font-semibold">{text(now)}</strong> <span className="text-muted">{now.label}</span></p>}
      </div>
      <div aria-hidden className="ml-14 mt-2 flex text-[0.8125rem] text-muted">{data.map((d, i) => <span key={d.label} className="min-w-0 flex-1 overflow-visible whitespace-nowrap text-center">{i % every === Math.floor(every / 2) ? <span className="relative left-1/2 inline-block -translate-x-1/2">{d.short}</span> : ""}</span>)}</div>
      <details className="mt-3 text-[0.9375rem]"><summary className="text-muted hover:text-fg">Show as a table</summary>
        <div className="mt-2 max-h-64 overflow-y-auto"><table className="figures w-full"><thead><tr className="text-left text-muted"><th className="font-normal">When</th><th className="text-right font-normal">{name}</th></tr></thead><tbody>{data.map((d) => <tr key={d.label} className="border-t border-line"><td className="py-1">{d.label}</td><td className="text-right">{text(d)}</td></tr>)}</tbody></table></div></details>
    </figure>
  );
}

/** Ranked bars, each with its figure at the end. */
export function Bars({ rows, none }: { rows: { label: string; value: number; text?: string; note?: ReactNode; href?: string }[]; none: string }) {
  const top = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.some((r) => r.value)) return <p className="text-muted">{none}</p>;
  return (
    <ul className="grid gap-3.5">{rows.map((r) => (
      <li key={r.label} className="group">
        <p className="flex items-baseline justify-between gap-4"><span className="min-w-0 truncate">{r.href ? <Link href={r.href} className="hover:text-accent">{r.label}</Link> : r.label}</span>{r.note && <span className="figures shrink-0 text-[0.875rem] text-muted">{r.note}</span>}</p>
        <p className="mt-1 flex items-center gap-2.5">{r.value > 0 && <span className="block h-2.5 min-w-0.5 rounded-r-[3px] transition-[filter] group-hover:brightness-125" style={{ width: `${(r.value / top) * 86}%`, background: GOLD }} />}<strong className="figures font-semibold leading-none">{r.text ?? r.value}</strong></p>
      </li>))}
    </ul>
  );
}
