"use client";
import { useRef, useState } from "react";
import { photoSrcSet, photoUrl } from "@/lib/media-url";

type View = { s: number; x: number; y: number };
const home: View = { s: 1, x: 0, y: 0 };

/** A photo that can be pinched, scrolled or double-clicked closer, then dragged around. At normal size a swipe changes photo. */
export function Zoom({ file, alt, onSwipe }: { file: string; alt: string; onSwipe: (step: 1 | -1) => void }) {
  const [view, setView] = useState(home);
  const box = useRef<HTMLDivElement>(null);
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef({ x: 0, y: 0, gap: 0, view: home });

  const keepInside = ({ s, x, y }: View): View => {
    if (s <= 1.02) return home;
    const { width, height } = box.current!.getBoundingClientRect();
    const [mx, my] = [(width * (s - 1)) / 2, (height * (s - 1)) / 2];
    return { s: Math.min(s, 5), x: Math.max(-mx, Math.min(mx, x)), y: Math.max(-my, Math.min(my, y)) };
  };
  const points = () => [...touches.current.values()];
  const gap = () => { const [a, b] = points(); return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  const begin = () => { const [p] = points(); if (p) start.current = { ...p, gap: gap(), view }; };

  return (
    <div
      ref={box} className="relative h-full touch-none select-none overflow-hidden" style={{ cursor: view.s > 1 ? "grab" : "zoom-in" }}
      onWheel={(e) => setView((v) => keepInside({ ...v, s: v.s * Math.exp(-e.deltaY / 400) }))}
      onDoubleClick={() => setView((v) => (v.s > 1 ? home : { s: 2.5, x: 0, y: 0 }))}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); begin(); }}
      onPointerMove={(e) => {
        if (!touches.current.has(e.pointerId)) return;
        touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const from = start.current;
        const [p] = points();
        if (from.gap && touches.current.size > 1) setView(keepInside({ ...from.view, s: (from.view.s * gap()) / from.gap }));
        else if (from.view.s > 1) setView(keepInside({ s: from.view.s, x: from.view.x + p.x - from.x, y: from.view.y + p.y - from.y }));
      }}
      onPointerUp={(e) => {
        const from = start.current;
        const dx = e.clientX - from.x;
        if (touches.current.size === 1 && !from.gap && from.view.s === 1 && Math.abs(dx) > 50) onSwipe(dx < 0 ? 1 : -1);
        touches.current.delete(e.pointerId); begin();
      }}
      onPointerCancel={(e) => { touches.current.delete(e.pointerId); begin(); }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photoUrl(file, 1600)} srcSet={photoSrcSet(file)} sizes={view.s > 1 ? "250vw" : "100vw"} alt={alt} draggable={false} className="size-full object-contain" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})`, transition: touches.current.size ? "none" : "transform 0.25s" }} />
    </div>
  );
}
