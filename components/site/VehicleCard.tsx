import Link from "next/link";
import { ViewTransition } from "react";
import { Photo } from "@/components/Photo";
import { cn } from "@/lib/cn";
import { km, priceText, shortRupees } from "@/lib/format";
import { drop } from "@/lib/saved";
import { type Vehicle, vehicleName } from "@/lib/vehicles";
import { CompareButton, SaveButton } from "./SaveButton";

const act = "min-h-11 justify-center border border-edge px-2 text-[0.9375rem] hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-obsidian";

/** `was` is the price when the visitor saved it, so a drop can be shown. */
export function VehicleCard({ v, was, eager, sizes = "(min-width: 80rem) 36vw, (min-width: 48rem) 48vw, 100vw" }: { v: Vehicle; was?: number | null; eager?: boolean; sizes?: string }) {
  const name = vehicleName(v);
  const less = drop(was, v.price);
  return (
    <article className="group relative">
      {/* On hover the cut corner opens further, onto an arrow. */}
      <div className="unveil relative">
      <span aria-hidden className="absolute bottom-0 right-0 grid h-16 w-14 place-items-end bg-accent p-1.5 text-obsidian opacity-0 transition-opacity duration-300 [clip-path:polygon(100%_0,100%_100%,0_100%)] group-hover:opacity-100"><svg width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 14 13 2M4 2h9v9" /></svg></span>
      <ViewTransition name={`car-${v.id}`} share="car-morph" default="none">
        <div className="cut relative aspect-[3/2] overflow-hidden bg-line transition-[--cut] duration-500 ease-glide [--cut:1.75rem] group-hover:[--cut:4.25rem]">
          {v.cover ? <Photo file={v.cover} alt={`${name} ${v.variant}`} sizes={sizes} eager={eager} className="transition-transform duration-[900ms] ease-glide group-hover:scale-[1.03]" />
            : <p className="grid h-full place-items-center text-muted">Photos to follow</p>}
        </div>
      </ViewTransition>
      </div>
      <div className="mt-3.5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="heading text-lg"><Link href={`/cars/${v.slug}`} className="transition-colors duration-300 after:absolute after:inset-0 group-hover:text-accent">{name}</Link></h3>
          <p className="truncate text-[0.9375rem] text-muted">{v.variant}</p>
        </div>
        <p className="figures shrink-0 text-right font-semibold text-accent">{priceText(v.price)}</p>
      </div>
      {less > 0 && <p className="figures mt-1 text-right font-semibold">{shortRupees(less)} less than when you saved it</p>}
      <p className="figures relative mt-2.5 border-t border-line pt-2.5 text-[0.9375rem]">{[v.year, km(v.km), v.fuel, v.transmission].join(", ")}</p>
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-4 text-[0.9375rem]">
        <p>
          <span className={cn(v.status === "reserved" && "font-semibold text-danger")}>{v.status === "reserved" ? "Reserved" : "Available"}</span>
          {v.demo && <span className="text-muted">, demo listing</span>}
          {v.has_spin && <span className="text-muted">, 360° view</span>}
        </p>
        </div>
      <div className="relative z-10 mt-3 grid grid-cols-2 gap-2"><CompareButton id={v.id} name={name} className={act} /><SaveButton id={v.id} name={name} price={v.price} className={act} /></div>
    </article>
  );
}
