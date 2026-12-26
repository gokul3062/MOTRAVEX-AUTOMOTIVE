/** Side profiles, drawn to one ground line so they compare at a glance. */
const shapes: Record<string, { body: string; glass: string }> = {
  Sedan: { body: "M3 25V20C3 16.500 5 15.500 9 15L18 13.500C24 8 29 6 38 6C46 6 51 8.500 57 13.500C66 14.500 74 15.500 76 18.500L77 25", glass: "M22 13.500C27 9.500 31 8.500 37 8.500V13.500ZM40 8.500C45 8.500 49 10 53 13.500H40Z" },
  "Coupé": { body: "M3 25V20C4 16.500 7 15.500 12 15C22 9 28 7 37 7C46 7 52 10 58 14C67 15 74 16 76 19L77 25", glass: "M22 14C28 10 33 9.300 39 9.500C45 9.700 49 11.500 53 14Z" },
  Convertible: { body: "M3 25V20C4 16.500 7 15 13 14.500H56C66 15 74 16 76 19L77 25", glass: "M43 14.500 49 7.500 58 14.500M20 14.500C21 11.500 26 11.500 27 14.500M31 14.500C32 11.500 37 11.500 38 14.500" },
  SUV: { body: "M4 24V9C5 5 7 4 11 4H42C49 4 52 7.500 57 12.500C67 13.500 74 14.500 75.500 17.500L76 24", glass: "M10 12.500V7H25V12.500ZM28 12.500V7H41C46 7 48.500 9.500 51 12.500Z" },
  MUV: { body: "M4 24V10C5 5 7 3.500 11 3.500H46C54 3.500 59 8.500 64 13.500C70 14.500 74 15.500 75.500 18L76 24", glass: "M9 12.500V6.500H24V12.500ZM27 12.500V6.500H43V12.500ZM46 12.500V6.500C51 6.700 55 9.500 58 12.500Z" },
  Estate: { body: "M4 25V12C6 7.500 8 6 13 6H40C47 6 51 8.500 57 13.500C66 14.500 74 15.500 76 18.500L77 25", glass: "M11 13.500 14 8.500H26V13.500ZM29 13.500V8.500H40C45 8.500 49 10 53 13.500Z" },
  Hatchback: { body: "M9 25V15C10 9 13 6 20 6H38C46 6 51 8.500 56 13.500C65 14.500 71 15.500 73 18.500L74 25", glass: "M15 13.500C16 10 18 8.500 22 8.500H33V13.500ZM36 8.500H39C45 8.500 48 10 52 13.500H36Z" },
};

export function BodyIcon({ body, className }: { body: string; className?: string }) {
  const s = shapes[body];
  return s ? (
    <svg viewBox="0 0 80 32" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden>
      <path d={s.body} /><path d={s.glass} strokeWidth="1.2" opacity="0.7" /><circle cx="17" cy="25" r="5" /><circle cx="61" cy="25" r="5" /><path d="M23 25H55M3 25H11M67 25H77" />
    </svg>
  ) : null;
}
