"use client";
import type { ModelViewerElement } from "@google/model-viewer";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

type Service = { slug: string; name: string; at_home: boolean };
/** Where each part is on the 3D car, and where the camera stands to look at it. */
const parts = [
  { name: "Engine and electronics", say: "Warning lights, rough starts, a service that's due.", at: "0m 0.74m 2.02m", facing: "0m 0.8m 0.6m", from: "-24deg 60deg 4.9m", look: "0m 0.55m 1.35m", does: ["general-servicing", "diagnostics", "mechanical-repairs"] },
  { name: "Brakes, wheels and suspension", say: "Squeal, vibration, pulling to one side, a harsh ride.", at: "-1.13m 0.36m 1.49m", facing: "-1m 0.1m 0m", from: "-78deg 82deg 3.7m", look: "-1m 0.42m 1.3m", does: ["mechanical-repairs", "diagnostics"] },
  { name: "Paint", say: "Swirls, scratches, dull panels, or a new car to protect.", at: "-1.1m 0.66m -0.3m", facing: "-1m 0.2m 0m", from: "-62deg 74deg 4.4m", look: "-0.7m 0.6m -0.1m", does: ["paint-correction", "ceramic-coating", "car-detailing"] },
  { name: "Cabin", say: "Leather, trim, stains, smells.", at: "-0.25m 1.08m 0.56m", facing: "0m 1m 0.4m", from: "-18deg 42deg 4m", look: "0m 0.7m 0.2m", does: ["car-detailing"] },
  { name: "The whole car", say: "Older, neglected, or simply not what it was.", at: "-0.27m 0.84m -1.8m", facing: "0m 0.6m -1m", from: "-146deg 70deg 6.8m", look: "0m 0.5m 0m", does: ["restoration", "general-servicing"] },
];
const START = "-40deg 74deg 8.7m";

/** Resolves once the page has been still for a moment. */
const pause = () => new Promise<void>((still) => {
  let t = setTimeout(done, 250);
  function done() { removeEventListener("scroll", again); still(); }
  function again() { clearTimeout(t); t = setTimeout(done, 250); }
  addEventListener("scroll", again, { passive: true });
});

/** Touch the part of the car that needs attention. The camera goes there and the right work is listed. */
export function CarExplorer({ services, model }: { services: Service[]; model: string }) {
  const box = useRef<HTMLDivElement>(null);
  const viewer = useRef<ModelViewerElement>(null);
  const [at, setAt] = useState<number | null>(null);
  const [state, setState] = useState<"waiting" | "ready" | "failed">("waiting");

  useEffect(() => {
    let live = true;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // The 3D library is large: fetched only as this part of the page comes near.
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      // Starting it up takes a moment of the browser's full attention, so it waits for a pause in the scrolling.
      pause().then(() => (live ? import("@google/model-viewer") : null)).then((library) => {
        if (!library) return;
        const { ModelViewerElement } = library;
        if (!live || !box.current) return;
        ModelViewerElement.dracoDecoderLocation = "/draco/";
        const el = document.createElement("model-viewer") as ModelViewerElement;
        Object.entries({
          src: model, alt: "3D concept car. Choose a part from the list to look at it.", "camera-controls": "", "disable-zoom": "", "touch-action": "pan-y", "interaction-prompt": "none", "camera-orbit": START, "field-of-view": "26deg",
          "min-camera-orbit": "auto 30deg auto", "max-camera-orbit": "auto 88deg auto", "interpolation-decay": "220", "orbit-sensitivity": "0.7", "tone-mapping": "agx", "environment-image": "neutral", "shadow-intensity": "1.5", "shadow-softness": "0.7", exposure: "1.25",
          ...(!still && { "auto-rotate": "", "auto-rotate-delay": "0", "rotation-per-second": "9deg" }), style: "width:100%;height:100%;background:transparent;cursor:grab;--poster-color:transparent;--progress-bar-color:transparent",
        }).forEach(([k, v]) => el.setAttribute(k, v));
        parts.forEach((p, i) => {
          const spot = document.createElement("button");
          Object.entries({ slot: `hotspot-${i}`, "data-position": p.at, "data-normal": p.facing, "data-visibility-attribute": "seen", class: "hotspot", type: "button", "aria-label": p.name }).forEach(([k, v]) => spot.setAttribute(k, v));
          spot.addEventListener("click", () => setAt(i));
          el.append(spot);
        });
        el.addEventListener("load", () => live && setState("ready"));
        el.addEventListener("error", () => live && setState("failed"));
        viewer.current = el;
        box.current.append(el);
      }).catch(() => live && setState("failed"));
    }, { rootMargin: "1200px" });
    near.observe(box.current!);
    return () => { live = false; near.disconnect(); viewer.current?.remove(); };
  }, [model]);

  useEffect(() => {
    const el = viewer.current;
    if (!el || state !== "ready") return;
    el.querySelectorAll(".hotspot").forEach((h, i) => h.toggleAttribute("data-on", i === at));
    if (at === null) return;
    el.removeAttribute("auto-rotate");
    el.resetTurntableRotation(0);
    el.cameraOrbit = parts[at].from;
    el.cameraTarget = parts[at].look;
  }, [at, state]);

  const back = () => { setAt(null); const el = viewer.current; if (el) { el.cameraOrbit = START; el.cameraTarget = "auto auto auto"; } };
  return (
    <div className="grid lg:min-h-[46rem] lg:grid-cols-[1.5fr_1fr]">
      <div className="drive relative aspect-[1/1] sm:aspect-[4/3] lg:aspect-auto">
        {/* The floor the car stands on. */}
        <div aria-hidden className="absolute inset-0 [background:repeating-linear-gradient(127deg,var(--line)_0_1px,transparent_1px_5.5rem)] [mask-image:radial-gradient(ellipse_60%_45%_at_50%_62%,#000,transparent)]" />
        <div ref={box} className={cn("absolute inset-0 transition-opacity duration-1000", state !== "ready" && "opacity-0")} />
        {state === "failed" && <p className="absolute inset-0 grid place-items-center px-8 text-center text-muted">The 3D car can&rsquo;t be shown on this device. The list still works.</p>}
        {at !== null && state === "ready" && <button type="button" onClick={back} className="button line small absolute bottom-4 left-5 lg:bottom-8 lg:left-10">Step back</button>}
      </div>
      <div className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:py-16 lg:pr-[clamp(1.25rem,4vw,4rem)]">
        <h2 className="arrive display text-[clamp(2.25rem,4.4vw,4.25rem)]">Where does it hurt?</h2>
        <ul className="mt-8 border-t border-rule">
          {parts.map((p, i) => {
            const on = at === i;
            return (
              <li key={p.name} className="arrive border-b border-line">
                <button type="button" aria-expanded={on} onClick={() => (on ? back() : setAt(i))} className="group flex w-full items-center justify-between gap-5 py-4 text-left">
                  <span className={cn("heading text-xl transition-[translate,color] duration-500 ease-glide group-hover:translate-x-2 lg:text-2xl", on && "translate-x-2 text-accent")}>{p.name}</span>
                  <span aria-hidden className={cn("size-3 shrink-0 rotate-45 border border-accent transition-colors duration-300", on && "bg-accent")} />
                </button>
                <div inert={!on} className={cn("grid transition-[grid-template-rows,opacity] duration-500 ease-glide", on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}><div className="overflow-hidden">
                  <p className="text-muted">{p.say}</p>
                  <div className="flex flex-wrap gap-2 pb-6 pt-4">{p.does.map((slug) => services.find((s) => s.slug === slug)).filter((s) => !!s).map((s) => <Link key={s.slug} href={`/book?service=${s.slug}`} className="cut border border-edge px-4 py-2.5 font-semibold transition-colors [--cut:0.6rem] hover:border-accent hover:bg-accent hover:text-obsidian">{s.name}</Link>)}</div>
                </div></div>
              </li>
            );
          })}
        </ul>
        <p className="mt-6 text-muted">Touch the car or pick from the list. Or <Link href="/services" className="link text-fg">see every service</Link></p>
      </div>
    </div>
  );
}
