"use client";
import { useState } from "react";
import { Photo } from "@/components/Photo";

/** Two photos of the same car with a divider to drag. It is a range input underneath, so keys and touch work too. */
export function Compare({ before, after, className }: { before: string; after: string; className?: string }) {
  const [x, setX] = useState(50);
  return (
    <div className={`relative touch-pan-y select-none overflow-hidden has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-champagne ${className ?? ""}`}>
      <Photo file={after} alt="After" sizes="(min-width: 64rem) 50vw, 100vw" />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }}><Photo file={before} alt="Before" sizes="(min-width: 64rem) 50vw, 100vw" /></div>
      <span className="absolute bottom-4 left-4 bg-obsidian px-3 py-1 text-[0.9375rem] font-medium text-ivory">Before</span>
      <span className="absolute bottom-4 right-4 bg-ivory px-3 py-1 text-[0.9375rem] font-medium text-obsidian">After</span>
      <div className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-ivory" style={{ left: `${x}%` }}>
        <span className="absolute left-1/2 top-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center bg-ivory text-obsidian">
          <svg width="22" height="12" viewBox="0 0 22 12" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M6 1 1 6l5 5M16 1l5 5-5 5" /></svg>
        </span>
      </div>
      <input type="range" min={0} max={100} value={x} onChange={(e) => setX(Number(e.target.value))} aria-label="Compare before and after" className="absolute inset-0 size-full cursor-ew-resize opacity-0" />
    </div>
  );
}
