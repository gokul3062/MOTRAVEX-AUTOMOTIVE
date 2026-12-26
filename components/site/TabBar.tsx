"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { SAVED } from "@/lib/saved";
import { useCarList } from "./useCarList";

/** Car pages and forms have their own button at the bottom of the screen. */
export const hasTabBar = (path: string) => !/^\/(cars\/.+|book|sell|find)/.test(path);
const tabs = [["/", "Home", "M2 9 11 2l9 7v10h-6v-6H8v6H2z"], ["/cars", "Cars", "M2 16v-5l3-1 2.500-5h7L17 10l3 1v5h-2M4 16h14M5 10h12M6.500 16v2M15.500 16v2"], ["/book", "Book", "M3 4h16v15H3zM3 8.500h16M7 1.500V6M15 1.500V6M7.500 13.500l2.500 2.500 4.500-4.500"], ["/home-service", "At home", "M1.500 5H12v10H1.500zM12 8h4l4 3.500V15h-8M5.500 15a2 2 0 1 0 0 3.500 2 2 0 0 0 0-3.500M15.500 15a2 2 0 1 0 0 3.500 2 2 0 0 0 0-3.500"], ["/garage", "Garage", "M2 19V7l9-5 9 5v12M5.500 19v-8h11v8M5.500 15h11"]] as const;

/** On phones the five main places are always within reach of a thumb. */
export function TabBar() {
  const path = usePathname();
  const saved = useCarList(SAVED).list.length;
  if (!hasTabBar(path)) return null;
  return (
    <>
      <div className="h-[calc(3.9rem+env(safe-area-inset-bottom))] bg-obsidian lg:hidden" />
      <nav aria-label="Quick links" className="tab-bar fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-obsidian pb-[env(safe-area-inset-bottom)] text-ivory lg:hidden">
        {tabs.map(([href, label, icon]) => {
          const on = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link key={href} href={href} aria-current={on ? "page" : undefined} className={cn("relative flex h-[3.85rem] flex-col items-center justify-center gap-1 text-[0.8125rem] font-medium transition-colors", on ? "text-champagne-light" : "text-stone")}>
              <svg viewBox="0 0 22 21" className="h-5.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden><path d={icon} /></svg>{label}
              {href === "/garage" && saved > 0 && <span className="figures absolute right-[calc(50%-1.4rem)] top-1.5 grid h-4 min-w-4 place-items-center bg-champagne-light px-1 text-[0.75rem] font-semibold leading-none text-obsidian">{saved}<span className="sr-only"> saved</span></span>}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
