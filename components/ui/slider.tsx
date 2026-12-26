"use client";
/* Based on shadcn/ui's Slider (Radix), drawn as a measuring scale. One value gives one handle, two give a range. */
import { Slider as S } from "radix-ui";
import { cn } from "@/lib/cn";

export function Slider({ labels, valueText, className, ...rest }: React.ComponentProps<typeof S.Root> & { labels: string[]; valueText?: (n: number) => string }) {
  const values = rest.value ?? rest.defaultValue ?? [];
  return (
    <S.Root className={cn("relative flex h-10 w-full touch-none select-none items-center", className)} {...rest}>
      <S.Track className="ticks relative h-full grow cursor-pointer"><span className="absolute inset-x-0 top-1/2 h-px bg-edge" /><S.Range className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-accent" /></S.Track>
      {values.map((v, i) => (
        <S.Thumb key={labels[i]} aria-label={labels[i]} aria-valuetext={valueText?.(v)} className="group block h-7 w-3.5 cursor-grab outline-none active:cursor-grabbing">
          <span className="block size-full bg-fg transition-[background-color,scale] duration-200 [clip-path:polygon(0_0,100%_0,100%_70%,50%_100%,0_70%)] group-hover:bg-accent group-focus-visible:scale-125 group-focus-visible:bg-accent" />
        </S.Thumb>
      ))}
    </S.Root>
  );
}
