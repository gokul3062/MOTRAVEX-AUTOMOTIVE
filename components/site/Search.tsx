"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Photo } from "@/components/Photo";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/cn";
import { priceText } from "@/lib/format";
import { type Catalogue, catalogue } from "./catalogue";

const pages = [["/book", "Book a service"], ["/home-service", "Service at your home"], ["/sell", "Sell your car"], ["/garage", "My garage"], ["/find", "Ask us to find a car"], ["/track", "Track a request"], ["/compare", "Compare cars"], ["/contact", "Contact us"], ["/faq", "Questions"]] as const;
type Hit = { href: string; title: string; note: string; cover?: string | null };

function search(all: Catalogue | undefined, text: string): Hit[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const match = (s: string) => words.every((w) => s.toLowerCase().includes(w));
  const cars = (all?.cars ?? []).filter((c) => match(`${c.name} ${c.variant} ${c.year} ${c.body} ${c.fuel}`)).map((c) => ({ href: `/cars/${c.slug}`, title: c.name, note: `${c.year} ${c.variant}, ${priceText(c.price)}`, cover: c.cover }));
  if (!words.length) return [...cars.slice(0, 5), ...pages.slice(0, 3).map(([href, title]) => ({ href, title, note: "" }))];
  const services = (all?.services ?? []).filter((s) => match(`${s.name} ${s.summary}`)).map((s) => ({ href: `/services/${s.slug}`, title: s.name, note: s.summary }));
  return [...cars, ...services, ...pages.filter(([, t]) => match(t)).map(([href, title]) => ({ href, title, note: "" }))].slice(0, 9);
}

/** Search everything from anywhere: the button, or Ctrl/Cmd K. Arrow keys move, Enter opens. */
export function Search() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [at, setAt] = useState(0);
  const [all, setAll] = useState<Catalogue>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); } };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => { if (open) { setText(""); setAt(0); setFailed(false); catalogue().then(setAll, () => setFailed(true)); } }, [open]);
  const hits = search(all, text);
  const go = (href: string) => { setOpen(false); router.push(href); };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger aria-label="Search" className="grid size-11 place-items-center transition-colors hover:text-champagne-light"><svg width="19" height="19" viewBox="0 0 19 19" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><circle cx="8" cy="8" r="6.6" /><path d="m13 13 5 5" /></svg></DialogTrigger>
      <DialogContent title="Search" className="on-dark cut inset-x-0 bottom-auto top-0 mx-auto max-h-svh max-w-3xl border border-edge bg-graphite [--cut:1.75rem] data-[state=open]:animate-open sm:top-[10vh] sm:max-h-[80vh] sm:w-[calc(100%-3rem)]">
        <div className="flex items-center gap-3 border-b border-edge pl-5 pr-2 sm:pl-7">
          <input autoFocus type="text" role="combobox" aria-expanded="true" aria-controls="search-hits" aria-activedescendant={hits[at] && `hit-${at}`} aria-label="Search cars and services" placeholder="Audi, SUV, brakes…" autoComplete="off" spellCheck={false} value={text}
            onChange={(e) => { setText(e.target.value); setAt(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (hits.length) setAt((at + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length); }
              if (e.key === "Enter" && hits[at]) { e.preventDefault(); go(hits[at].href); }
            }}
            className="heading min-w-0 grow bg-transparent py-5 text-xl outline-none placeholder:font-normal placeholder:text-muted sm:text-2xl" />
          <DialogClose className="px-3 py-3 font-semibold">Close</DialogClose>
        </div>
        <ul id="search-hits" role="listbox" aria-label="Results" className="p-2 sm:p-3">
          {hits.map((h, i) => (
            <li key={h.href} id={`hit-${i}`} role="option" aria-selected={i === at} onPointerMove={() => i !== at && setAt(i)} onClick={() => go(h.href)}
              className={cn("relative flex min-h-14 cursor-pointer items-center gap-4 py-2 pr-4 transition-[padding,background-color] duration-200", i === at ? "bg-line pl-5" : "pl-3")}>
              {h.cover && <span className="relative h-12 w-18 shrink-0 overflow-hidden"><Photo file={h.cover} alt="" sizes="72px" /></span>}
              <span className="min-w-0"><span className="block font-semibold">{h.title}</span>{h.note && <span className="figures block truncate text-[0.9375rem] text-muted">{h.note}</span>}</span>
            </li>
          ))}
        </ul>
        <p role="status" className="px-6 pb-6 text-muted empty:hidden">{failed ? "Search isn't available just now. Every car is on the Cars page." : !all ? "Loading…" : hits.length === 0 ? "Nothing matches that. Try a make, a body style or a kind of work." : ""}</p>
      </DialogContent>
    </Dialog>
  );
}
