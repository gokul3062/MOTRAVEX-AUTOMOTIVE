import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Photo } from "@/components/Photo";
import { PageHead } from "@/components/site/PageHead";
import { cn } from "@/lib/cn";
import { km, priceText } from "@/lib/format";
import { STATES } from "@/lib/options";
import { COMPARE, inOrder, parseList } from "@/lib/saved";
import { type Vehicle, vehicleName, vehiclesById } from "@/lib/vehicles";
import { ClearAll, Remove } from "./Remove";

export const metadata: Metadata = { title: "Compare cars", robots: { index: false } };

type Row = { label: string; show: (v: Vehicle) => string | number | null; of?: (v: Vehicle) => number | null; best?: "low" | "high"; says?: string };
const rows: Row[] = [
  { label: "Price", show: (v) => priceText(v.price), of: (v) => v.price, best: "low", says: "Lowest" },
  { label: "Year", show: (v) => v.year, of: (v) => v.year, best: "high", says: "Newest" },
  { label: "Driven", show: (v) => km(v.km), of: (v) => v.km, best: "low", says: "Least" },
  { label: "Power", show: (v) => v.power_bhp && `${v.power_bhp} bhp`, of: (v) => v.power_bhp, best: "high", says: "Most" },
  { label: "Torque", show: (v) => v.torque_nm && `${v.torque_nm} Nm`, of: (v) => v.torque_nm, best: "high", says: "Most" },
  { label: "Engine", show: (v) => v.engine }, { label: "Fuel", show: (v) => v.fuel }, { label: "Gearbox", show: (v) => v.transmission }, { label: "Drive", show: (v) => v.drivetrain },
  { label: "Body", show: (v) => v.body }, { label: "Seats", show: (v) => v.seats }, { label: "Colour", show: (v) => v.colour }, { label: "Registered in", show: (v) => STATES[v.state] ?? null }, { label: "Number of owners", show: (v) => v.owners },
];

export default async function ComparePage() {
  const list = parseList((await cookies()).get(COMPARE)?.value).slice(0, 3);
  const cars = inOrder(list.length ? await vehiclesById(list.map((k) => k.id)) : [], list);
  /** The winning figure, unless every car has the same one. */
  const winner = ({ of, best }: Row) => {
    if (!of || cars.length < 2) return null;
    const all = cars.map(of).filter((n) => n !== null);
    return new Set(all).size < 2 ? null : best === "low" ? Math.min(...all) : Math.max(...all);
  };
  return (
    <>
      <PageHead title="Compare cars" back={["/cars", "All cars"]}>{cars.length > 0 ? "Can't decide? Here they are side by side, with the better figure marked in each row." : undefined}</PageHead>
      <div className="on-dark bg-obsidian py-10 lg:py-14"><div className="wrap">
        {cars.length === 0 ? <div><p className="text-lg">Press Compare on two or three cars and they&rsquo;ll line up here.</p><Link href="/cars" className="button mt-6">Explore cars</Link></div> : (
          <div className="-mx-5 overflow-x-auto px-5">
            <table className="w-full table-fixed border-collapse text-left" style={{ minWidth: `${8 + cars.length * 11}rem` }}>
              <thead><tr><td className="w-24 lg:w-44" />{cars.map((v) => (
                <th key={v.id} scope="col" className="pb-6 pr-4 align-top font-normal lg:pr-8">
                  <Link href={`/cars/${v.slug}`} className="group block"><span className="cut relative block aspect-[3/2] overflow-hidden bg-line [--cut:1.25rem]">{v.cover && <Photo file={v.cover} alt="" sizes="(min-width: 64rem) 28vw, 45vw" className="transition-transform duration-[900ms] ease-glide group-hover:scale-[1.03]" />}</span><span className="heading mt-4 block text-lg transition-colors group-hover:text-accent lg:text-2xl">{vehicleName(v)}</span></Link>
                  <span className="mb-2 block text-muted">{v.variant}{v.demo && ", demo listing"}</span><Remove id={v.id} name={vehicleName(v)} />
                </th>))}{cars.length < 3 && <td className="pb-6 align-top"><Link href="/cars" className="cut grid aspect-[3/2] place-items-center border border-dashed border-edge text-center font-semibold transition-colors [--cut:1.25rem] hover:border-accent hover:text-accent">Add a car</Link></td>}</tr></thead>
              <tbody>{rows.filter((r) => cars.some((v) => r.show(v))).map((r) => { const top = winner(r); return (
                <tr key={r.label} className="border-t border-line transition-colors hover:bg-graphite"><th scope="row" className="py-4 pr-3 align-top font-normal text-muted">{r.label}</th>
                  {cars.map((v) => { const won = top !== null && r.of?.(v) === top; return <td key={v.id} className={cn("figures py-4 pr-4 align-top lg:pr-8 lg:text-lg", won && "font-semibold text-accent")}>{r.show(v) || <span className="text-muted">Not stated</span>}{won && <span className="block text-[0.9375rem] font-normal">{r.says}</span>}</td>; })}
                </tr>); })}</tbody>
            </table>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4"><Link href="/cars" className="button">Back to all cars</Link><ClearAll /></div>
          </div>
        )}
      </div></div>
    </>
  );
}
