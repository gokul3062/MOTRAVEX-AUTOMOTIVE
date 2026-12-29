"use client";
import { useEffect, useRef } from "react";
import { Photo } from "@/components/Photo";

/** Where the headlamps are. Without motion the light stays here. */
const REST = [47, 46];
const SWEEP = 2600, IDLE = 1800;
/** The lamp stays below this height, in percent, so the menu above it is always easy to read. */
const CEILING = 36;

/**
 * The car in a dark garage with a round lamp on it. The lamp sweeps along the car, follows the pointer, and
 * wanders by itself when nobody is moving it.
 *
 * `lit` is the same photo made bright, behind a round mask. The mask moves one way and the photo inside it the
 * other, so the car stays still. Only transforms change, and it stops while the page scrolls, to keep both smooth.
 */
export function HeroPhoto({ file, lit, alt }: { file: string; lit: string; alt: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !box.current) return;
    const root = box.current, mask = root.querySelector<HTMLElement>("[data-lamp]")!, photo = mask.firstElementChild as HTMLElement;
    const at = [-30, 40], start = performance.now() + 900;
    let frame = 0, steered = 0, pointer = REST, w = 0, h = 0, rest: ReturnType<typeof setTimeout>;
    const size = new ResizeObserver(() => { w = root.offsetWidth; h = root.offsetHeight; });
    size.observe(root);
    const draw = (now: number) => {
      const t = (now - start) / 1000;
      // On a phone the words cover the lower half, so the lamp keeps to the glass and the bonnet above them.
      const to = steered && now - steered < IDLE ? pointer
        : now - start < SWEEP ? [-30 + 150 * Math.max(0, (now - start) / SWEEP), 40 + 8 * t]
        : [50 + 36 * Math.sin(t * 0.42 + 0.5), w < 1024 ? 29 + 6 * Math.sin(t * 0.67) : 50 + 14 * Math.sin(t * 0.67)];
      for (const i of [0, 1]) at[i] += (to[i] - at[i]) * 0.085;
      const x = ((at[0] - 50) / 100) * w, y = ((at[1] - 50) / 100) * h;
      mask.style.transform = `translate3d(${x}px,${y}px,0)`;
      photo.style.transform = `translate3d(${-x}px,${-y}px,0)`;
      frame = requestAnimationFrame(draw);
    };
    const run = () => { if (!frame && !document.hidden && scrollY < innerHeight * 0.6) frame = requestAnimationFrame(draw); };
    const stop = () => { cancelAnimationFrame(frame); frame = 0; clearTimeout(rest); rest = setTimeout(run, 180); };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = root.getBoundingClientRect();
      steered = performance.now(); pointer = [((e.clientX - r.left) / r.width) * 100, Math.max(CEILING, ((e.clientY - r.top) / r.height) * 100)];
    };
    addEventListener("pointermove", move, { passive: true });
    addEventListener("scroll", stop, { passive: true });
    run();
    return () => { stop(); clearTimeout(rest); size.disconnect(); removeEventListener("pointermove", move); removeEventListener("scroll", stop); };
  }, []);
  const crop = "object-[42%_50%] lg:object-bottom";
  return (
    <div ref={box} className="hero-photo absolute inset-0 overflow-clip">
      <Photo file={file} alt={alt} sizes="100vw" eager className={crop} />
      {/* Lighter on phones, where the car is smaller and the words already sit on their own shade. */}
      <div className="absolute inset-0 bg-black/30 lg:bg-black/55" />
      <div data-lamp className="lamp-pool pointer-events-none absolute -inset-1/2" style={{ transform: `translate(${(REST[0] - 50) / 2}%, ${(REST[1] - 50) / 2}%)` }}>
        <div className="absolute inset-1/4 will-change-transform" style={{ transform: `translate(${50 - REST[0]}%, ${50 - REST[1]}%)` }}><Photo file={lit} alt="" sizes="100vw" className={crop} /></div>
      </div>
    </div>
  );
}
