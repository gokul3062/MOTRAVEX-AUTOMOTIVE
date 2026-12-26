/** Shown until the car is first turned. */
export function DragHint({ show }: { show: boolean }) {
  return (
    <p aria-hidden className={`pointer-events-none absolute inset-x-0 bottom-6 flex items-center justify-center gap-4 font-medium transition-opacity duration-500 ${show ? "" : "opacity-0"}`}>
      <svg width="26" height="12" viewBox="0 0 26 12" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M6 1 1 6l5 5M1 6h24" /></svg>Drag the car to turn it<svg width="26" height="12" viewBox="0 0 26 12" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m20 1 5 5-5 5M25 6H1" /></svg>
    </p>
  );
}
