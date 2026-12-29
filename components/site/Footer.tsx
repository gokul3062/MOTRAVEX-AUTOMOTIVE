import Link from "next/link";
import { Photo } from "@/components/Photo";
import { business, mailLink, messages, whatsappLink } from "@/lib/business";

const columns = [
  ["Cars", [["/cars", "All cars"], ["/garage", "My garage"], ["/compare", "Compare cars"], ["/find", "Find me a car"], ["/sell", "Sell your car"]]],
  ["Workshop", [["/services", "Services"], ["/book", "Book a service"], ["/home-service", "Service at home"], ["/track", "Track a request"]]],
  ["Company", [["/about", "About"], ["/contact", "Contact"], ["/faq", "Questions"]]],
] as const;

export function Footer() {
  const chat = whatsappLink(messages.general());
  return (
    <footer className="bg-obsidian text-ivory">
      {/* Every page ends in the driver's seat, which opens to the full width as it is reached. */}
      <div className="fill relative flex min-h-80 items-end overflow-clip lg:min-h-[26rem]">
        <div className="fill-photo absolute inset-0"><Photo file="/photos/cabin.jpg" alt="" sizes="100vw" className="object-[50%_58%]" /></div>
        <div className="absolute inset-0 bg-linear-to-t from-obsidian via-obsidian/45 to-obsidian/20" />
        <p className="wrap display relative pb-8 text-[clamp(1.875rem,3.6vw,3.25rem)] lg:pb-12">Beyond Ownership.<br />Beyond Ordinary.</p>
      </div>
      <div className="wrap pb-10 pt-10 lg:pt-14">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-24">
          <div className="flex flex-wrap content-start gap-3"><Link href="/cars" className="button">Explore cars</Link><Link href="/book" className="button line">Book a service</Link></div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
            {columns.map(([title, links]) => (
              <nav key={title} aria-label={title}>
                <h2 className="mb-3 font-semibold text-champagne-light">{title}</h2>
                <ul className="grid gap-1">{links.map(([href, label]) => <li key={href}><Link href={href} className="inline-block py-1 hover:underline hover:underline-offset-4">{label}</Link></li>)}</ul>
              </nav>
            ))}
          </div>
        </div>
        {(business.phone || business.email || business.address || chat) && (
          <address className="mt-14 flex flex-wrap gap-x-10 gap-y-3 not-italic">
            {business.phone && <a href={`tel:${business.phone.replace(/\s/g, "")}`} className="link">{business.phone}</a>}
            {business.email && <a href={mailLink()!} className="link">{business.email}</a>}
            {chat && <a href={chat} className="link">WhatsApp</a>}
            {business.address && <span>{business.address}</span>}
          </address>
        )}
        <div className="mt-12 flex flex-wrap items-end justify-between gap-x-10 gap-y-6 border-t border-line pt-8 text-[0.9375rem] text-stone">
          <p>{business.name}</p>
          <p className="flex flex-wrap gap-x-7 gap-y-2"><Link href="/privacy" className="hover:underline">Privacy</Link><Link href="/terms" className="hover:underline">Terms</Link><span>© {new Date().getFullYear()}</span></p>
        </div>
      </div>
    </footer>
  );
}
