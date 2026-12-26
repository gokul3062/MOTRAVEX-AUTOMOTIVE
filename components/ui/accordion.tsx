"use client";
/* Based on shadcn/ui's Accordion (Radix), stripped back to MOTRAVEX's own look. */
import { Accordion as A } from "radix-ui";

export function Accordion({ items }: { items: { q: string; a: React.ReactNode }[] }) {
  return (
    <A.Root type="multiple" className="border-t border-rule">
      {items.map(({ q, a }) => (
        <A.Item key={q} value={q} className="border-b border-line">
          <A.Header>
            <A.Trigger className="group flex w-full items-center justify-between gap-6 py-6 text-left text-lg font-semibold transition-colors hover:text-accent">
              {q}
              <span aria-hidden className="relative size-4 shrink-0 text-accent before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-current after:absolute after:inset-y-0 after:left-1/2 after:w-px after:bg-current after:transition-transform group-data-[state=open]:after:scale-y-0" />
            </A.Trigger>
          </A.Header>
          <A.Content className="overflow-hidden data-[state=closed]:animate-fold data-[state=open]:animate-unfold"><div className="max-w-[44rem] pb-7 text-muted">{a}</div></A.Content>
        </A.Item>
      ))}
    </A.Root>
  );
}
