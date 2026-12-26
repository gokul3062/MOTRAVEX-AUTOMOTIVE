"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { shortRupees } from "@/lib/format";
import { drop, inOrder, parseList, RECENT, SAVED } from "@/lib/saved";
import { type BriefCar, catalogue } from "./catalogue";

const NEWEST = "mx_newest";
const cookie = (name: string) => document.cookie.split("; ").find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1);
type News = { fresh: BriefCar[]; cheaper: { car: BriefCar; by: number }[]; last?: BriefCar };

/**
 * For returning visitors, once a visit: cars that arrived since they were last here, drops on cars they saved,
 * and the car they were looking at. Says nothing on a first visit, or when there is nothing to say.
 */
export function WelcomeBack() {
  const path = usePathname();
  const [news, setNews] = useState<News>();
  const here = path === "/" || path === "/cars";
  useEffect(() => {
    if (!here || sessionStorage.getItem(NEWEST)) return;
    const timer = setTimeout(async () => {
      try {
        const { cars } = await catalogue();
        const before = Number(cookie(NEWEST));
        sessionStorage.setItem(NEWEST, "1");
        document.cookie = `${NEWEST}=${Math.max(0, ...cars.map((c) => c.id))}; path=/; max-age=31536000; samesite=lax`;
        if (!before) return;
        const saved = parseList(cookie(SAVED));
        const found: News = {
          fresh: cars.filter((c) => c.id > before),
          cheaper: inOrder(cars, saved).map((car) => ({ car, by: drop(saved.find((k) => k.id === car.id)?.price, car.price) })).filter((x) => x.by > 0),
          last: inOrder(cars, parseList(cookie(RECENT)))[0],
        };
        if (found.fresh.length || found.cheaper.length || found.last) setNews(found);
      } catch { /* No news is fine. */ }
    }, 1800);
    return () => clearTimeout(timer);
  }, [here]);
  if (!news || !here) return null;
  const { fresh, cheaper, last } = news;
  const row = "group flex items-baseline justify-between gap-5 border-t border-line py-3 hover:text-accent";
  return (
    <aside aria-label="Since your last visit" className="on-dark animate-panel cut fixed inset-x-3 bottom-[calc(4.6rem+env(safe-area-inset-bottom))] z-40 border border-edge bg-graphite p-5 [--cut:1.5rem] sm:inset-x-auto lg:bottom-6 sm:right-6 sm:w-96 sm:p-6">
      <div className="mb-3 flex items-center justify-between"><p className="heading text-xl">Welcome back</p><button type="button" onClick={() => setNews(undefined)} className="-my-2 -mr-2 px-2 py-2 font-semibold hover:text-accent">Close</button></div>
      {fresh.length > 0 && <Link href={fresh.length === 1 ? `/cars/${fresh[0].slug}` : "/cars"} className={row}><span>{fresh.length === 1 ? `New: ${fresh[0].name}` : `${fresh.length} cars arrived since your last visit`}</span><span aria-hidden>→</span></Link>}
      {cheaper.slice(0, 2).map(({ car, by }) => <Link key={car.id} href={`/cars/${car.slug}`} className={row}><span>{car.name}, which you saved</span><span className="figures shrink-0 font-semibold text-accent">{shortRupees(by)} less</span></Link>)}
      {last && <Link href={`/cars/${last.slug}`} className={row}><span>Back to the {last.name}</span><span aria-hidden>→</span></Link>}
    </aside>
  );
}
