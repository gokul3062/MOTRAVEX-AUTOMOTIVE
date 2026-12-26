"use client";
import { useEffect, useRef, useState } from "react";
import { photoUrl } from "@/lib/media-url";
import { DragHint } from "./DragHint";

/**
 * A car photographed from every side. Dragging the car turns it, and it glides to a stop when let go.
 * The photos are fetched only once this view is opened.
 */
export function Spin({ files, name }: { files: string[]; name: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState(0);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [touched, setTouched] = useState(false);
  const turnBy = useRef<(frames: number) => void>(() => {});

  useEffect(() => {
    const c = canvas.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stop = new AbortController();
    const on = { signal: stop.signal };
    let frames: HTMLImageElement[] = [];
    let at = 0; // position in frames, with fractions, so slow drags add up
    let shown = -1;
    let speed = 0;
    let tick = 0;
    let held: { x: number; t: number } | null = null;

    const draw = () => {
      const n = ((Math.round(at) % frames.length) + frames.length) % frames.length;
      if (n === shown) return;
      const img = frames[(shown = n)];
      if (c.width !== img.naturalWidth) { c.width = img.naturalWidth; c.height = img.naturalHeight; }
      c.getContext("2d")!.drawImage(img, 0, 0);
      c.setAttribute("aria-valuenow", String(Math.round((n / frames.length) * 360)));
    };
    const glide = () => {
      at += speed; speed *= 0.94; draw();
      tick = Math.abs(speed) > 0.02 ? requestAnimationFrame(glide) : 0;
    };
    const halt = () => { cancelAnimationFrame(tick); tick = 0; };
    turnBy.current = (n) => { halt(); at += n; draw(); setTouched(true); };

    const width = window.innerWidth > 900 ? 1600 : 960;
    Promise.all(files.map(async (f) => {
      const img = new Image();
      img.src = photoUrl(f, width);
      try { await img.decode(); return img; } catch { return null; } finally { if (!stop.signal.aborted) setLoaded((n) => n + 1); }
    })).then((all) => {
      if (stop.signal.aborted) return;
      frames = all.filter((i) => i !== null);
      // With too many photos missing the car would jump about, so say so instead.
      if (frames.length < files.length * 0.8) return setState("failed");
      setState("ready"); draw();
      if (!still) { speed = frames.length / 60; glide(); } // a short turn shows that it moves
    });

    c.addEventListener("pointerdown", (e) => { if (!frames.length) return; halt(); speed = 0; c.setPointerCapture(e.pointerId); held = { x: e.clientX, t: e.timeStamp }; setTouched(true); }, on);
    c.addEventListener("pointermove", (e) => {
      if (!held) return;
      // Dragging the full width of the picture turns the car once round.
      const moved = ((e.clientX - held.x) / c.clientWidth) * frames.length;
      speed = 0.6 * speed + 0.4 * ((moved / Math.max(1, e.timeStamp - held.t)) * 16);
      held = { x: e.clientX, t: e.timeStamp };
      at += moved; draw();
    }, on);
    const letGo = (e: PointerEvent) => { if (!held) return; if (still || e.timeStamp - held.t > 80) speed = 0; held = null; glide(); };
    c.addEventListener("pointerup", letGo, on);
    c.addEventListener("pointercancel", letGo, on);
    return () => { stop.abort(); halt(); };
  }, [files]);

  if (state === "failed") return <p role="alert" className="grid h-full place-items-center px-6 text-center">The 360° view couldn&rsquo;t load. The photos are still available.</p>;
  return (
    <div className="absolute inset-0">
      {state === "loading" && (
        <div className="absolute inset-0 grid place-items-center" role="status">
          <div className="w-56 text-center"><p>Loading 360° view</p><span className="mt-3 block h-0.5 bg-line"><span className="block h-full origin-left bg-accent transition-transform" style={{ transform: `scaleX(${loaded / files.length})` }} /></span></div>
        </div>
      )}
      <canvas
        ref={canvas} tabIndex={0} role="slider" aria-label={`Turn the ${name}`} aria-valuemin={0} aria-valuemax={360} aria-valuenow={0}
        className={`size-full cursor-grab touch-pan-y select-none object-cover -outline-offset-4 active:cursor-grabbing ${state === "ready" ? "" : "invisible"}`}
        onKeyDown={(e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); turnBy.current(d); } }}
      />
      {state === "ready" && <DragHint show={!touched} />}
    </div>
  );
}
