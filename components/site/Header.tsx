"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/cn";
import { SAVED } from "@/lib/saved";
import { Wordmark } from "./Logo";
import { Search } from "./Search";
import { useCarList } from "./useCarList";

const links = [["/cars", "Cars"], ["/services", "Services"], ["/home-service", "At home"], ["/sell", "Sell your car"], ["/about", "About"], ["/contact", "Contact"]] as const;

/** The garage door, with the number of cars kept inside. */
function GarageLink() {
  const n = useCarList(SAVED).list.length;
  return (
    <Link href="/garage" aria-label={n ? `My garage, ${n} saved` : "My garage"} title="My garage" className="relative grid size-11 place-items-center transition-colors hover:text-champagne-light">
      <svg width="22" height="19" viewBox="0 0 22 19" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><path d="M1 18V6.5L11 1l10 5.500V18M5 18V10h12v8M5 14h12" /></svg>
      {n > 0 && <span key={n} className="animate-open figures absolute right-0 top-0.5 grid h-[1.1rem] min-w-[1.1rem] place-items-center bg-champagne-light px-1 text-[0.8125rem] font-semibold leading-none text-obsidian">{n}</span>}
    </Link>
  );
}

/** Sign in, or the account once signed in. The page itself says which. */
function AccountLink({ current }: { current?: "page" }) {
  return (
    <Link href="/account" aria-label="Your account" title="Your account" aria-current={current} className="grid size-11 place-items-center transition-colors hover:text-champagne-light aria-[current=page]:text-champagne-light">
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden><circle cx="10" cy="6" r="4.2" /><path d="M1.5 19v-2.5L5.500 13h9l4 3.500V19" /></svg>
    </Link>
  );
}

export function Header() {
  const path = usePathname();
  const [top, setTop] = useState(true);
  const [open, setOpen] = useState(false);
  const mark = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => setTop(e.isIntersecting));
    seen.observe(mark.current!);
    return () => seen.disconnect();
  }, []);
  const clear = path === "/" && top;
  const current = (href: string) => (path === href || path.startsWith(`${href}/`) ? "page" as const : undefined);
  return (
    <>
      <div ref={mark} className="absolute top-0 h-8 w-px" />
      <header className={cn("site-header top-0 z-40 w-full text-ivory transition-colors duration-500", path === "/" ? "fixed" : "sticky", clear ? "bg-transparent" : "bg-obsidian")}>
        <div className="wrap flex h-[4.75rem] items-center justify-between gap-3 lg:gap-8">
          <Link href="/" className="block py-3" aria-label="MOTRAVEX AUTOMOTIVE, home">
            <Wordmark animate className="h-[1.0625rem] w-auto max-[22rem]:h-[0.9rem] sm:h-5" />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-6 lg:flex xl:gap-9">
            {links.map(([href, label]) => (
              <Link key={href} href={href} aria-current={current(href)} className="relative whitespace-nowrap py-2 text-[0.975rem] font-medium transition-colors before:absolute before:-left-3.5 before:top-1/2 before:size-1.5 before:-translate-y-1/2 before:rotate-45 before:bg-champagne-light before:opacity-0 before:transition-opacity hover:text-champagne-light aria-[current=page]:text-champagne-light aria-[current=page]:before:opacity-100">{label}</Link>
            ))}
            <div className="flex items-center gap-1"><Search /><GarageLink /><AccountLink current={current("/account")} /></div>
            <Link href="/book" className="button line small">Book a service</Link>
          </nav>
          <div className="flex items-center lg:hidden"><Search />
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger className="-mr-3 px-3 py-3 font-semibold">Menu</DialogTrigger>
            <DialogContent title="Menu" className="flex flex-col bg-obsidian text-ivory">
              <div className="wrap flex h-[4.75rem] shrink-0 items-center justify-between">
                <Wordmark className="h-[1.0625rem] w-auto" />
                <DialogClose className="-mr-3 px-3 py-3 font-semibold">Close</DialogClose>
              </div>
              <nav aria-label="Main" className="wrap flex grow flex-col justify-between gap-10 py-6">
                <ul>
                  {links.map(([href, label]) => (
                    <li key={href} className="border-b border-line"><Link href={href} onClick={() => setOpen(false)} className="display block py-4 text-[1.75rem]">{label}</Link></li>
                  ))}
                </ul>
                <div className="grid gap-5 pb-6">
                  <Link href="/book" onClick={() => setOpen(false)} className="button">Book a service</Link>
                  <div className="flex flex-wrap justify-center gap-x-8 gap-y-3"><Link href="/account" onClick={() => setOpen(false)} className="link">Your account</Link><Link href="/track" onClick={() => setOpen(false)} className="link">Track a request</Link><Link href="/find" onClick={() => setOpen(false)} className="link">Find me a car</Link></div>
                </div>
              </nav>
            </DialogContent>
          </Dialog></div>
        </div>
      </header>
    </>
  );
}
