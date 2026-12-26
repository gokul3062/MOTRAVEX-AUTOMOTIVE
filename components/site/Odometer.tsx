import { cn } from "@/lib/cn";

/** A number whose digits roll to their new value, like a trip meter. Read out as plain text. */
export function Odometer({ value, className }: { value: string; className?: string }) {
  const chars = [...value];
  return (
    <span className={cn("figures inline-flex whitespace-pre", className)}>
      <span className="sr-only">{value}</span>
      {chars.map((c, i) => (
        // Counted from the right, so the units stay the units as the number grows.
        <span key={chars.length - i} aria-hidden className="inline-block h-[1.2em] overflow-hidden leading-[1.2]">
          {/\d/.test(c)
            ? <span className="block transition-transform duration-700 ease-glide" style={{ transform: `translateY(${Number(c) * -1.2}em)` }}>{[..."0123456789"].map((n) => <span key={n} className="block h-[1.2em]">{n}</span>)}</span>
            : c}
        </span>
      ))}
    </span>
  );
}
