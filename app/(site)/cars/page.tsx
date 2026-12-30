import type { Metadata } from "next";
import Link from "next/link";
import { ViewTransition } from "react";
import { PageHead } from "@/components/site/PageHead";
import { VehicleCard } from "@/components/site/VehicleCard";
import { listVehicles, stock, stockRange, type VehicleFilter } from "@/lib/vehicles";
import { BrandBar, Browse, FilterRail, Results, Toolbar } from "./Filters";

export const metadata: Metadata = { title: "Pre-owned luxury cars", description: "Browse pre-owned luxury cars by make, model, price, year and mileage. Prices, mileage and availability shown on every car.", alternates: { canonical: "/cars" } };

const KEYS = ["make", "model", "body", "minPrice", "maxPrice", "minYear", "maxYear", "maxKm", "fuel", "transmission", "state", "owners", "sort"] as const;

export default async function Cars({ searchParams }: PageProps<"/cars">) {
  const query = await searchParams;
  const values: VehicleFilter = {};
  for (const k of KEYS) { const v = query[k]; if (typeof v === "string" && v) values[k] = v; }
  const [cars, inStock, range] = await Promise.all([listVehicles(values), stock(), stockRange()]);
  const filters = { values: values as Record<string, string>, stock: inStock, range };
  return (
    <>
      <PageHead photo="/photos/showroom.jpg" title={values.make ? `Pre-owned ${values.make}` : "The collection"} />
      <div className="on-dark bg-obsidian pb-10 pt-4 lg:pb-14">
        <Browse>
          <div className="wrap"><BrandBar {...filters} /></div>
          <div className="wrap grid gap-10 lg:grid-cols-[14.5rem_1fr] xl:gap-12">
            <FilterRail {...filters} />
            <div>
              <Toolbar {...filters} count={cars.length} />
              <Results>
                {cars.length > 0
                  ? <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-3 sm:max-xl:[&>:nth-child(even)]:[--i:1] xl:[&>:nth-child(3n+2)]:[--i:1] xl:[&>:nth-child(3n)]:[--i:2]">{cars.map((v, i) => <ViewTransition key={v.id} default="none" update="car-move" enter="car-in" exit="car-out"><div><VehicleCard v={v} eager={i < 3} sizes="(min-width: 80rem) 26vw, (min-width: 40rem) 46vw, 100vw" /></div></ViewTransition>)}</div>
                  : (
                    <div className="max-w-lg py-10">
                      <h2 className="heading text-2xl">No cars match all of that</h2>
                      <p className="mt-3 text-muted">Try a wider price or year range. If you&rsquo;re after something specific, tell us and we&rsquo;ll let you know when one comes in.</p>
                      <div className="mt-6 flex gap-6"><Link href="/cars" className="link">Show every car</Link><Link href={values.make ? `/find?make=${encodeURIComponent(values.make)}` : "/find"} className="link">Ask us to find it</Link></div>
                    </div>
                  )}
              </Results>
            </div>
          </div>
        </Browse>
      </div>
    </>
  );
}
