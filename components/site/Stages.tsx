import type { CSSProperties, ReactNode } from "react";
import { Photo } from "@/components/Photo";

/** Cards that pile up as they are scrolled, each title staying in view above the next (see .stage in globals.css). */
export function Stages({ items, as: Title = "h3" }: { items: readonly { title: string; text: string; photo: string; action?: ReactNode }[]; as?: "h2" | "h3" }) {
  return (
    <ol>
      {items.map((s, i) => (
        <li key={s.title} className="stage mb-6 grid overflow-clip border-t border-rule bg-graphite text-ivory sm:grid-cols-[1.15fr_1fr] lg:min-h-[23rem]" style={{ "--i": i } as CSSProperties}>
          <div className="flex flex-col justify-between gap-8 p-6 lg:px-9 lg:pb-9 lg:pt-5">
            <Title className="display text-[clamp(1.6rem,2.3vw,2.25rem)] sm:whitespace-nowrap">{s.title}</Title>
            <div><p className="text-lg text-stone">{s.text}</p>{s.action && <div className="mt-5">{s.action}</div>}</div>
          </div>
          <div className="relative aspect-[16/10] sm:aspect-auto"><Photo file={s.photo} alt="" sizes="(min-width: 64rem) 28vw, (min-width: 40rem) 46vw, 100vw" /></div>
        </li>
      ))}
    </ol>
  );
}
