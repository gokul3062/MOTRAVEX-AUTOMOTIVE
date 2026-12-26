/**
 * The MOTRAVEX wordmark, drawn as strokes on a 60-unit cap height. A has no crossbar, so A and V are the same
 * shape turned over and sit locked together; the symbol's M is cut to the same angle.
 */
const STROKE = 9.5;
const letters: { d: string; x: number }[] = [
  { x: 0, d: "M4.75 60V0M3 -2L41 47L79 -2M77.25 60V0" },
  { x: 95, d: "M30 4.75H52A25.25 25.25 0 0 1 52 55.25H30A25.25 25.25 0 0 1 30 4.75Z" },
  { x: 185, d: "M0 4.75H70M35 4.75V60" },
  { x: 269, d: "M4.75 60V4.75H46A15.5 15.5 0 0 1 46 35.75H4.75M38 35.75L64 62" },
  { x: 341, d: "M4 64L38 -8L72 64" },
  { x: 395, d: "M4 -4L38 68L72 -4" },
  { x: 484, d: "M60 4.75H4.75V55.25H60M4.75 30H54" },
  { x: 556, d: "M3 -3L69 63M69 -3L3 63" },
];

export function Wordmark({ className, animate }: { className?: string; animate?: boolean }) {
  return (
    <svg viewBox="0 0 628 60" className={className} role="img" aria-label="MOTRAVEX" fill="none" stroke="currentColor" strokeWidth={STROKE} strokeMiterlimit={10}>
      {letters.map(({ d, x }, i) => (
        // The nested svg clips each letter to the cap height, which gives the diagonals their flat cut.
        <svg key={x} x={x} width="90" height="60" viewBox="0 0 90 60" overflow="hidden">
          <path d={d} className={animate ? "logo-letter" : undefined} style={animate ? { animationDelay: `${i * 55}ms` } : undefined} />
        </svg>
      ))}
    </svg>
  );
}

export function Symbol({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 60" className={className} aria-hidden fill="none" strokeWidth="11" strokeMiterlimit={10}>
      <path d="M3 66L30.5 -8L50 44.5L69.5 -8L97 66" stroke="currentColor" />
    </svg>
  );
}
