"use client";
import { cn } from "@/lib/cn";
import { COMPARE, SAVED } from "@/lib/saved";
import { useCarList } from "./useCarList";

type Props = { id: number; name: string; price: number | null; className?: string };
const look = "inline-flex items-center gap-2 font-semibold transition-colors hover:text-accent disabled:opacity-50 disabled:hover:text-inherit";

export function SaveButton({ id, name, price, className }: Props) {
  const { has, toggle } = useCarList(SAVED);
  const saved = has(id);
  return (
    <button type="button" onClick={() => toggle({ id, price })} aria-pressed={saved} aria-label={`${saved ? "Remove" : "Save"} ${name}`} className={cn(look, className)}>
      <svg viewBox="0 0 14 18" className={cn("h-[1.1rem] w-auto transition-[fill,scale] duration-300 ease-glide", saved ? "scale-110 fill-current" : "fill-transparent")} stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M1 1h12v15.5l-6-4.5-6 4.5z" /></svg>
      {saved ? "Saved" : "Save"}
    </button>
  );
}

export function CompareButton({ id, name, className }: Omit<Props, "price">) {
  const { has, toggle, full } = useCarList(COMPARE);
  const on = has(id);
  return (
    <button type="button" disabled={full && !on} title={full && !on ? "Three cars at a time. Take one out first." : undefined} onClick={() => toggle({ id, price: null })} aria-pressed={on} aria-label={`${on ? "Stop comparing" : "Compare"} ${name}`} className={cn(look, className)}>
      <svg viewBox="0 0 20 16" className="h-4 w-auto" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
        <path d="M1 1h6.5v14H1z" className={cn("transition-[fill] duration-300", on && "fill-current")} /><path d="M12.5 1H19v14h-6.5z" className={cn("transition-[fill] delay-75 duration-300", on && "fill-current")} />
      </svg>
      {on ? "Comparing" : "Compare"}
    </button>
  );
}
