"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Nav({ links }: { links: [string, string, number][] }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto lg:flex-col">
      {links.map(([href, label, n]) => (
        <Link key={href} href={href} aria-current={(href === "/admin" ? path === href : path.startsWith(href)) ? "page" : undefined} className="relative flex shrink-0 items-center justify-between gap-3 px-4 py-2.5 font-medium text-muted transition-colors hover:text-fg aria-[current=page]:text-fg aria-[current=page]:bg-line">
          {label}{n > 0 && <span className="figures min-w-6 bg-accent px-1.5 text-center text-[0.875rem] font-semibold text-obsidian">{n}</span>}
        </Link>
      ))}
    </nav>
  );
}
