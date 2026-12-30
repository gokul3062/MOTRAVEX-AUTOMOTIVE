"use client";
import { type CSSProperties, type ReactNode, useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * One chapter of the homepage's opening. The section is taller than the window; while it passes, its picture stays
 * put and the camera makes one slow `move`. The next chapter slides over it on the logo's angle.
 *
 * All the movement is CSS that follows the scroll (see .scene in globals.css), so the browser can run it off the main
 * thread. The script only marks when the words should show, with data-on.
 */
export function Scene({ picture, move, label, first, last, height = 300, children }: {
  picture: ReactNode;
  move: "in" | "across" | "out";
  /** Read out for the chapter dots. */
  label: string;
  first?: boolean;
  last?: boolean;
  /** Height in window heights; the longer, the slower. */
  height?: number;
  children: ReactNode;
}) {
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = section.current!;
    if (calm()) { el.toggleAttribute("data-on", true); return; }
    // The words come in as the picture nears the top, and leave before the next chapter slides over them.
    const update = () => {
      const { top, height: h } = el.getBoundingClientRect();
      el.toggleAttribute("data-on", top < innerHeight * 0.4 && -top < (h - innerHeight) * (last ? 0.92 : 0.48));
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => { removeEventListener("scroll", update); removeEventListener("resize", update); };
  }, [last]);

  return (
    <section ref={section} data-scene={label} data-on={first ? "" : undefined} className={cn("scene relative", !first && "scene-next")} style={{ "--h": `${height}svh` } as CSSProperties}>
      <div className="scene-stage sticky top-0 h-svh overflow-clip bg-obsidian">
        {/* On a phone the picture stops short of the foot, so the car sits above the words. */}
        <div className="scene-enter absolute inset-x-0 top-0 h-[76%] lg:h-full"><div className={`scene-${move} absolute inset-0`}>{picture}</div></div>
        {children}
      </div>
    </section>
  );
}

/** Dots at the side that show which chapter is on screen, and jump to one. Only while the opening shows. */
export function SceneDots({ labels }: { labels: string[] }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!;
    const scenes = [...document.querySelectorAll<HTMLElement>("[data-scene]")];
    const dots = [...el.querySelectorAll("button")];
    const update = () => {
      const mid = innerHeight / 2;
      let active = -1;
      scenes.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) active = i; });
      el.toggleAttribute("data-on", active >= 0);
      dots.forEach((d, i) => d.setAttribute("aria-current", String(i === active)));
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);
  const go = (i: number) => {
    const s = document.querySelectorAll<HTMLElement>("[data-scene]")[i];
    if (s) scrollTo({ top: s.getBoundingClientRect().top + scrollY + 2, behavior: calm() ? "auto" : "smooth" });
  };
  return (
    <div ref={box} className="scene-dots fixed right-[clamp(0.75rem,2vw,2rem)] top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-1 lg:flex">
      {labels.map((t, i) => (
        <button key={t} type="button" onClick={() => go(i)} className="group flex min-h-8 items-center justify-end gap-3" aria-label={`Chapter ${i + 1}: ${t}`}>
          <span className="bg-obsidian px-2 py-1 text-[0.875rem] text-ivory opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">{t}</span>
          <span className="block h-px w-5 bg-ivory/60 transition-all group-aria-[current=true]:w-10 group-aria-[current=true]:bg-ivory" />
        </button>
      ))}
    </div>
  );
}
