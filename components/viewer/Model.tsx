"use client";
import { useEffect, useRef, useState } from "react";
import { DragHint } from "./DragHint";

/** A 3D car to turn in any direction and move closer to. The 3D library is large, so it is fetched only when this view is opened. */
export function Model({ src, name }: { src: string; name: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    let live = true;
    const el = document.createElement("model-viewer");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    Object.entries({
      src, alt: `3D model of the ${name}. Use the arrow keys to turn it.`, "camera-controls": "", "touch-action": "pan-y", "interaction-prompt": "none",
      // Turns slowly by itself until someone takes hold of it.
      ...(!still && { "auto-rotate": "", "auto-rotate-delay": "0", "rotation-per-second": "14deg" }),
      "camera-orbit": "-38deg 80deg 78%", "min-camera-orbit": "auto 5deg 35%", "max-camera-orbit": "auto 89deg 110%", "field-of-view": "26deg", "interpolation-decay": "120", "orbit-sensitivity": "0.7", "tone-mapping": "agx",
      "environment-image": "neutral", "shadow-intensity": "1.4", "shadow-softness": "0.7", exposure: "1.25",
      style: "width:100%;height:100%;background:transparent;cursor:grab;--poster-color:transparent;--progress-bar-color:#cbc0a8",
    }).forEach(([k, v]) => el.setAttribute(k, v));
    el.addEventListener("load", () => live && setState("ready"));
    el.addEventListener("error", () => live && setState("failed"));
    el.addEventListener("camera-change", (e) => {
      if ((e as CustomEvent).detail?.source !== "user-interaction") return;
      el.removeAttribute("auto-rotate");
      if (live) setTouched(true);
    });
    import("@google/model-viewer").then(({ ModelViewerElement }) => {
      if (!live) return;
      ModelViewerElement.dracoDecoderLocation = "/draco/";
      box.current?.append(el);
    }).catch(() => live && setState("failed"));
    return () => { live = false; el.remove(); };
  }, [src, name]);
  return (
    <div className="absolute inset-0">
      <div ref={box} className={`size-full transition-opacity duration-700 ${state === "ready" ? "" : "opacity-0"}`} />
      {state !== "ready" && <p role="status" className="pointer-events-none absolute inset-0 grid place-items-center px-6 text-center">{state === "loading" ? "Loading 360° view" : "The 360° view couldn't load on this device. The photos are still available."}</p>}
      {state === "ready" && <DragHint show={!touched} />}
    </div>
  );
}
