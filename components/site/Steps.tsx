"use client";
import { MotionConfig } from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Submit, useFormState } from "@/components/form";
import { GearGate } from "./GearGate";

/**
 * One form shown a step at a time. Every step stays on the page, so nothing typed is lost and it all
 * submits together. Use inside ActionForm.
 */
export function Steps({ steps, submit, start = 0 }: { steps: { title: string; content: ReactNode }[]; submit: string; start?: number }) {
  const [[at, was], setGear] = useState([start, start]);
  const shift = (to: number) => setGear(([now]) => [to, now]);
  const [moved, setMoved] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const { state } = useFormState();
  const last = at === steps.length - 1;
  const panels = () => [...(root.current?.querySelectorAll<HTMLElement>("[data-step]") ?? [])];

  // The server found a problem: go back to the step it is on.
  useEffect(() => {
    if (!state.errors) return;
    const names = Object.keys(state.errors);
    const i = panels().findIndex((p) => names.some((n) => p.querySelector(`[name="${n}"]`)));
    if (i >= 0) { shift(i); requestAnimationFrame(() => panels()[i].querySelector<HTMLElement>("[aria-invalid=true]")?.focus()); }
  }, [state]);

  useEffect(() => { if (moved) root.current?.querySelector<HTMLElement>("[data-step]:not([hidden]) h2")?.focus({ preventScroll: false }); }, [at, moved]);

  function next() {
    const invalid = [...panels()[at].querySelectorAll<HTMLInputElement>("input, select, textarea")].find((f) => !f.checkValidity());
    if (invalid) return void invalid.reportValidity();
    setMoved(true);
    shift(at + 1);
  }
  return (
    <div ref={root} onKeyDown={(e) => { if (e.key === "Enter" && !last && e.target instanceof HTMLInputElement) { e.preventDefault(); next(); } }}>
      <MotionConfig reducedMotion="user"><GearGate titles={steps.map((s) => s.title)} at={at} was={was} onPick={(i) => { setMoved(true); shift(i); }} /></MotionConfig>
      {steps.map((s, i) => (
        <div key={i} data-step hidden={i !== at} className={moved ? "animate-panel" : undefined}>
          <h2 tabIndex={-1} className="heading mb-6 scroll-mt-80 text-2xl outline-none">{s.title}</h2>
          {s.content}
        </div>
      ))}
      <div className="mt-9 flex flex-wrap items-center gap-6">
        {last ? <Submit>{submit}</Submit> : <button key="next" type="button" className="button" onClick={next}>Continue</button>}
        {at > 0 && <button type="button" className="link" onClick={() => shift(at - 1)}>Back</button>}
      </div>
    </div>
  );
}
