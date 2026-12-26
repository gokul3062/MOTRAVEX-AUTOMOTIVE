"use client";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import dynamic from "next/dynamic";
import { useRef, useState, ViewTransition } from "react";
import { Photo } from "@/components/Photo";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/cn";
import { modelUrl, videoPoster, videoUrl } from "@/lib/media-url";
import type { Media, MediaKind } from "@/lib/options";
import { Zoom } from "./Zoom";

const Spin = dynamic(() => import("./Spin").then((m) => m.Spin), { ssr: false });
const Model = dynamic(() => import("./Model").then((m) => m.Model), { ssr: false });

const labels: Record<MediaKind, string> = { exterior: "Exterior", spin: "360° view", model: "360° view", interior: "Interior", video: "Video" };
const Arrow = ({ back }: { back?: boolean }) => <svg width="20" height="14" viewBox="0 0 20 14" fill="none" stroke="currentColor" strokeWidth="1.5" className={back ? "rotate-180" : ""} aria-hidden><path d="M0 7h18M12 1l6 6-6 6" /></svg>;
const square = "grid size-12 place-items-center bg-obsidian/70 text-ivory transition-colors hover:bg-obsidian";

/** Photos, 360° view and video of one car. Only the kinds that exist are offered. */
export function Viewer({ id, name, media }: { id: number; name: string; media: Media[] }) {
  const of = (k: MediaKind) => media.filter((m) => m.kind === k).map((m) => m.file);
  // Fewer than 24 frames is a slideshow, not a rotation.
  // A 3D model turns every way, so it takes the place of the photo set when a car has both.
  const kinds = (Object.keys(labels) as MediaKind[]).filter((k) => of(k).length > (k === "spin" ? 23 : 0) && !(k === "spin" && of("model").length));
  const [kind, setKind] = useState<MediaKind>(kinds[0] ?? "exterior");
  const [[at, step], setAt] = useState<[number, number]>([0, 1]);
  const [open, setOpen] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const [spin] = useState(() => of("spin"));
  const files = of(kind);
  const still = kind === "exterior" || kind === "interior";
  const go = (d: 1 | -1) => setAt(([i]) => [(i + d + files.length) % files.length, d]);
  const caption = `${name}, ${labels[kind].toLowerCase()} photo ${at + 1} of ${files.length}`;
  const keys = (e: React.KeyboardEvent) => { if (still && files.length > 1 && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.preventDefault(); go(e.key === "ArrowRight" ? 1 : -1); } };

  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.4, ease: [0.22, 0.8, 0.24, 1] }}>
      <section aria-label={`Photos and views of the ${name}`} onKeyDown={keys}>
        <ViewTransition name={`car-${id}`} share="car-morph" default="none">
          <div ref={stage} className="relative aspect-[4/3] overflow-hidden bg-graphite text-ivory sm:aspect-[16/9] lg:max-h-[78svh] lg:w-full">
            {!files.length && <p className="grid h-full place-items-center text-stone">Photos to follow</p>}
            {still && files.length > 0 && (
              <>
                <AnimatePresence initial={false} custom={step}>
                  <motion.button
                    key={files[at]} type="button" custom={step} aria-label={`Open ${caption} full screen`} className="absolute inset-0 cursor-zoom-in touch-pan-y"
                    variants={{ enter: (d: number) => ({ x: d * 60, opacity: 0 }), rest: { x: 0, opacity: 1 }, leave: (d: number) => ({ x: d * -60, opacity: 0 }) }}
                    initial="enter" animate="rest" exit="leave" drag={files.length > 1 ? "x" : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25} dragDirectionLock
                    onDragEnd={(_, i) => { if (Math.abs(i.offset.x) > 60) go(i.offset.x < 0 ? 1 : -1); }}
                    onTap={() => setOpen(true)} onClick={(e) => { if (e.detail === 0) setOpen(true); }}
                  >
                    <Photo file={files[at]} alt={caption} sizes="(min-width: 92rem) 84rem, 100vw" eager={at === 0} className="pointer-events-none" />
                  </motion.button>
                </AnimatePresence>
                {files.length > 1 && (
                  <div className="absolute bottom-0 right-0 flex items-stretch">
                    <p className="figures grid place-items-center bg-obsidian/70 px-4 text-[0.9375rem]" aria-live="polite">{at + 1} of {files.length}</p>
                    <button type="button" className={square} onClick={() => go(-1)} aria-label="Previous photo"><Arrow back /></button>
                    <button type="button" className={square} onClick={() => go(1)} aria-label="Next photo"><Arrow /></button>
                  </div>
                )}
              </>
            )}
            {kind === "spin" && <Spin files={spin} name={name} />}
            {kind === "model" && <Model src={modelUrl(files[0])} name={name} />}
            {kind === "video" && <video key={files[at]} src={videoUrl(files[at])} poster={videoPoster(files[at])} controls playsInline preload="none" className="size-full object-contain" />}
            {(kind === "spin" || kind === "model") && typeof document !== "undefined" && document.fullscreenEnabled && (
              <button type="button" className={cn(square, "absolute right-0 top-0")} aria-label="Full screen" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : stage.current?.requestFullscreen())}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M1 6V1h5M10 1h5v5M15 10v5h-5M6 15H1v-5" /></svg>
              </button>
            )}
          </div>
        </ViewTransition>

        {(kinds.length > 1 || files.length > 1) && (
          <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
            {kinds.length > 1 && (
              <div className="flex shrink-0 gap-6 overflow-x-auto" role="group" aria-label="Choose a view">
                {kinds.map((k) => <button key={k} type="button" aria-pressed={k === kind} onClick={() => { setKind(k); setAt([0, 1]); }} className="shrink-0 border-b-2 border-transparent py-2 font-semibold text-stone transition-colors hover:text-ivory aria-pressed:border-champagne-light aria-pressed:text-ivory">{labels[k]}</button>)}
              </div>
            )}
            {(still || kind === "video") && files.length > 1 && (
              <div className="flex gap-2 overflow-x-auto p-1 lg:ml-auto">
                {files.map((f, i) => (
                  <button key={f} type="button" onClick={() => setAt([i, i > at ? 1 : -1])} aria-label={`Show ${still ? "photo" : "video"} ${i + 1}`} aria-current={i === at || undefined} className={cn("relative h-14 w-20 shrink-0 overflow-hidden outline-offset-1 transition-opacity", i === at ? "outline-2 outline-champagne-light" : "opacity-60 hover:opacity-100")}>
                    {still ? <Photo file={f} alt="" sizes="80px" /> : <>Video {i + 1}</>}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={`${name}, photos`} className="overflow-hidden bg-obsidian text-ivory" onKeyDown={keys}>
          {still && files.length > 0 && <Zoom key={files[at]} file={files[at]} alt={caption} onSwipe={go} />}
          <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4"><p className="figures bg-obsidian/70 px-3 py-2 text-[0.9375rem]">{at + 1} of {files.length}</p><DialogClose className="bg-obsidian/70 px-4 py-2 font-semibold">Close</DialogClose></div>
          {files.length > 1 && <div className="absolute bottom-0 right-0 flex"><button type="button" className={square} onClick={() => go(-1)} aria-label="Previous photo"><Arrow back /></button><button type="button" className={square} onClick={() => go(1)} aria-label="Next photo"><Arrow /></button></div>}
          <p className="pointer-events-none absolute bottom-4 left-4 text-[0.9375rem] text-stone max-sm:hidden">Scroll or double-click to move closer</p>
        </DialogContent>
      </Dialog>
    </MotionConfig>
  );
}
