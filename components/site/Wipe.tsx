"use client";
import { type ReactNode, useEffect, useRef, useState } from "react";

type Layer = { id: string | number; from: 1 | -1; node: ReactNode; ready: boolean };

/**
 * Shows one thing at a time. The next is drawn over the last behind the logo's slanted edge. `from` 1 enters
 * from the left, -1 from the right. A photo is fetched and unpacked first, so it never slides in half-loaded.
 */
export function Wipe({ id, from = 1, children }: { id: string | number; from?: 1 | -1; children: ReactNode }) {
  const [layers, setLayers] = useState<Layer[]>([{ id, from, node: children, ready: true }]);
  const top = layers.at(-1)!;
  if (top.id !== id) setLayers([...layers.filter((l) => l.ready && l.id !== id).slice(-1), { id, from, node: children, ready: false }]);
  return layers.map((l, i) => (
    <Sheet key={l.id} first={layers.length === 1} layer={l} onReady={() => setLayers((all) => all.map((x) => (x.id === l.id ? { ...x, ready: true } : x)))}
      onDone={() => i > 0 && setLayers((all) => (all.at(-1)?.id === l.id ? [all.at(-1)!] : all))} />
  ));
}

function Sheet({ layer, first, onReady, onDone }: { layer: Layer; first: boolean; onReady: () => void; onDone: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const still = useRef(first);
  useEffect(() => {
    if (layer.ready) return;
    let live = true;
    const img = box.current?.querySelector("img");
    if (img) img.loading = "eager";
    const go = () => { if (live) { live = false; onReady(); } };
    const late = setTimeout(go, 2500);
    (img ? img.decode() : Promise.resolve()).then(go, go);
    return () => { live = false; clearTimeout(late); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layer.id]);
  return (
    <div ref={box} onAnimationEnd={(e) => e.target === box.current && onDone()} className={`absolute inset-0 ${!layer.ready ? "invisible" : still.current ? "" : layer.from > 0 ? "wipe-right" : "wipe-left"}`}>{layer.node}</div>
  );
}
