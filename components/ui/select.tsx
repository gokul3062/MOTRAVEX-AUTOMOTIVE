"use client";
/* Based on shadcn/ui's Select (Radix): keyboard, type-to-find and screen readers all work as in a native one. */
import { Select as S } from "radix-ui";
import { useState } from "react";
import { cn } from "@/lib/cn";

export type Option = string | { value: string; label: string; note?: string };
const ANY = "\u0000any";

type Props = {
  name?: string; id?: string; options: readonly Option[]; placeholder?: string; value?: string; defaultValue?: string;
  onValue?: (value: string) => void; disabled?: boolean; className?: string; "aria-invalid"?: true; "aria-describedby"?: string; "aria-label"?: string;
};

/** `placeholder` adds a first choice that means nothing chosen. */
export function Select({ name, id, options, placeholder, value, defaultValue, onValue, disabled, className, ...aria }: Props) {
  const all = options.map((o) => (typeof o === "string" ? { value: o, label: o, note: undefined } : o));
  const [own, setOwn] = useState(defaultValue ?? (placeholder === undefined ? (all[0]?.value ?? "") : ""));
  const now = value ?? own;
  const choose = (v: string) => { const next = v === ANY ? "" : v; setOwn(next); onValue?.(next); };
  return (
    <S.Root value={now || ANY} onValueChange={choose} disabled={disabled}>
      {name && <input type="hidden" name={name} value={now} />}
      <S.Trigger id={id} {...aria} className={cn("input group flex items-center justify-between gap-3", className)}>
        <span className="truncate"><S.Value /></span>
        <S.Icon asChild><svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="1.6" className="shrink-0 transition-transform duration-300 ease-glide group-data-[state=open]:rotate-180"><path d="m1 1.5 5 5 5-5" /></svg></S.Icon>
      </S.Trigger>
      <S.Portal>
        <S.Content position="popper" sideOffset={6} className="on-dark z-[60] max-h-[min(24rem,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] max-w-[92vw] overflow-hidden border border-edge bg-graphite shadow-[0_24px_60px_-12px_rgb(0_0_0/0.7)] data-[state=open]:animate-open">
          <S.Viewport className="p-1.5">
            {[...(placeholder === undefined ? [] : [{ value: ANY, label: placeholder, note: undefined }]), ...all].map((o) => (
              <S.Item key={o.value} value={o.value} className="group relative flex min-h-11 cursor-pointer items-center justify-between gap-6 py-2 pl-4 pr-3 outline-none transition-[padding,background-color] duration-200 data-[highlighted]:bg-line data-[highlighted]:pl-5 data-[state=checked]:font-semibold data-[state=checked]:text-accent">
                <S.ItemText>{o.label}</S.ItemText>
                {o.note ? <span className="figures text-[0.9375rem] font-normal text-muted">{o.note}</span>
                  : <S.ItemIndicator><svg width="13" height="10" viewBox="0 0 13 10" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="m1 5 4 4 7-8" /></svg></S.ItemIndicator>}
              </S.Item>
            ))}
          </S.Viewport>
        </S.Content>
      </S.Portal>
    </S.Root>
  );
}
