import Link from "next/link";
import { Photo } from "@/components/Photo";
import { CarExplorer } from "@/components/site/CarExplorer";
import { Collection } from "@/components/site/Collection";
import { Compare } from "@/components/site/Compare";
import { QuickVisit } from "@/components/site/Doorstep";
import { HeroPhoto } from "@/components/site/HeroPhoto";
import { Showcase } from "@/components/site/Showcase";
import { business, siteUrl, whatsappLink, messages } from "@/lib/business";
import { clock, day, km, priceText } from "@/lib/format";
import { listServices } from "@/lib/services";
import { nextOpening } from "@/lib/slots";
import { featuredVehicles, listVehicles, vehicleName } from "@/lib/vehicles";

export const revalidate = 300;

export default async function Home() {
  const [featured, all, services, opening] = await Promise.all([featuredVehicles(3), listVehicles(), listServices(), nextOpening()]);
  const compare = services.find((s) => s.before_image && s.after_image);
  const cars = featured.filter((v) => v.cover).map((v) => ({
    slug: v.slug, name: vehicleName(v), make: v.make, model: v.model, variant: v.variant, file: v.cover!, price: priceText(v.price),
    specs: [["Year", String(v.year)], ["Driven", km(v.km)], ...(v.power_bhp ? [["Power", `${v.power_bhp} bhp`]] : [])] as [string, string][],
  }));
  const chat = whatsappLink(messages.general());
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org", "@type": ["AutoDealer", "AutoRepair"], name: business.name, slogan: business.tagline, url: siteUrl,
        ...(business.phone && { telephone: business.phone }), ...(business.address && { address: business.address }),
      }) }} />

      <div className="relative">
      <section className="hero relative flex min-h-[calc(100svh-3.9rem)] flex-col justify-end overflow-clip bg-obsidian text-ivory lg:min-h-svh">
        <div className="hero-stage absolute inset-0">
          <HeroPhoto file="/photos/hero.jpg" lit="/photos/hero-lit.jpg" alt="Black Bentley Continental GT in a dark garage, headlamps lit" />
          <div className="absolute inset-0 bg-linear-to-t from-obsidian via-obsidian/80 via-55% to-obsidian/10 lg:via-obsidian/25 lg:via-55% lg:to-obsidian/30" />
          {/* Shade behind the menu, above the lamp. */}
          <div className="absolute inset-x-0 top-0 h-52 bg-linear-to-b from-obsidian via-obsidian/75 via-45% to-transparent" />
        </div>
        <div className="hero-light pointer-events-none absolute inset-0 opacity-0" style={{ background: "radial-gradient(circle at 50% 58%, rgb(18 19 20 / 0.55), #121314 45%)" }} />
        <div className="hero-words wrap relative pb-[calc(15svh+1.5rem)] pt-28">
          <h1 className="display text-[clamp(1.95rem,6.2vw,7rem)]"><span className="line-up"><span>Where Luxury</span></span> <span className="line-up" style={{ "--i": 1 } as React.CSSProperties}><span>Meets Performance.</span></span></h1>
          <div className="rise"><div className="mt-7 flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            <p className="max-w-[34rem] text-lg text-stone">The first owner took the big drop in price. You get the car. Buy, sell and service, all under one roof.{opening && <span className="mt-2 block text-[0.9375rem]"><Link href="/book" className="link text-ivory">Next workshop opening: {day(opening.date).replace(/ \d{4}$/, "")}, {clock(opening.slot)}</Link></span>}</p>
            <div className="flex flex-col gap-3 xs:flex-row">
              <Link href="/cars" className="button">Explore cars</Link>
              <Link href="/book" className="button line">Book a service</Link>
            </div>
          </div></div>
        </div>
        <a href="#featured" className="cue absolute bottom-[3svh] left-[clamp(1.25rem,4vw,4rem)] z-20 flex min-h-11 items-center gap-3 font-semibold"><svg width="16" height="24" viewBox="0 0 16 24" fill="none" stroke="var(--color-champagne-light)" strokeWidth="2" aria-hidden><path d="m2 4 6 6 6-6" /><path d="m2 13 6 6 6-6" /></svg><span className="max-sm:sr-only">Scroll</span></a>
      </section>

      {cars.length > 0 && (
        <section id="featured" className="peek relative z-10 -mt-[21svh] text-ivory"><Showcase cars={cars} /></section>
      )}
      </div>

      <section className="sheet on-light bg-ivory py-20 lg:py-28"><div className="wrap">
        <Collection cars={all.map(({ id, slug, make, model, variant, year, km, price, power_bhp, cover }) => ({ id, slug, make, model, variant, year, km, price, power_bhp, cover }))} />
      </div></section>

      <section className="on-dark overflow-x-clip bg-obsidian"><CarExplorer model="/models/concept.glb" services={services.map(({ slug, name, at_home }) => ({ slug, name, at_home }))} /></section>

      <section className="relative overflow-clip bg-obsidian text-ivory">
        <div className="door relative aspect-[4/3] lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[58%] lg:[clip-path:polygon(26%_0,100%_0,100%_100%,0_100%)]"><Photo file="/photos/general-servicing.jpg" alt="" sizes="(min-width: 64rem) 58vw, 100vw" /></div>
        <div className="wrap relative py-14 lg:py-44"><div className="lg:max-w-[42%]">
          <h2 className="arrive display text-[clamp(2.25rem,5.4vw,5.5rem)]">We&rsquo;ll come to your car</h2>
          <p className="mt-6 text-lg text-stone">Flat battery? Service due? No time to bring it in? Tell us where it&rsquo;s parked and pick a slot. You can follow the visit on your phone.</p>
          <QuickVisit services={services.filter((s) => s.at_home).map(({ slug, name }) => ({ slug, name }))} />
          <Link href="/home-service" className="link mt-7">How a home visit works</Link>
        </div></div>
      </section>

      {compare && (
        <section className="on-dark bg-graphite lg:grid lg:grid-cols-2">
          <Compare before={compare.before_image!} after={compare.after_image!} className="fill aspect-[4/5] lg:aspect-auto lg:min-h-[46rem]" />
          <div className="wrap flex flex-col justify-center py-16 lg:max-w-[44rem] lg:py-24 lg:pl-20">
            <h2 className="arrive display text-[clamp(2.25rem,4.4vw,4.25rem)]">Same car. One wash.</h2>
            <p className="mt-5 max-w-[32rem] text-lg">Drag across to see it. {compare.description} <span className="text-muted">Sample photos.</span></p>
            <Link href={`/services/${compare.slug}`} className="link mt-7 self-start">What {compare.name.toLowerCase()} includes</Link>
          </div>
        </section>
      )}

      <section className="on-dark bg-obsidian py-20 lg:py-32">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-24">
          <h2 className="arrive display text-[clamp(2.25rem,5vw,5rem)]">What to expect from us</h2>
          <dl className="grid gap-x-14 gap-y-10 sm:grid-cols-2">
            {[
              ["We tell you what we don't know", "No service book? Not inspected yet? The car's page says so in plain words, before you spend a day coming to see it."],
              ["We're still here after the sale", "Bring it back to us for its service, a repair or a good clean. We already know the car."],
              ["You talk to a person", "Someone here reads every request and gets back to you. No automatic yes that turns into a no."],
              ["No app, no password", "Your mobile number and a reference are enough to check a booking, cancel it or see past work on your car."],
            ].map(([t, d]) => <div key={t} className="arrive border-t border-rule pt-5"><dt className="heading text-xl">{t}</dt><dd className="mt-2 text-muted">{d}</dd></div>)}
          </dl>
        </div>
      </section>

      <section className="relative overflow-clip bg-obsidian text-ivory">
        <div className="fill relative aspect-[4/3] overflow-clip lg:absolute lg:inset-0 lg:aspect-auto"><div className="fill-photo absolute inset-0"><Photo file="/photos/sell.jpg" alt="Black Porsche Cayman at sunset" sizes="100vw" /></div><div className="absolute inset-0 hidden bg-linear-to-r from-obsidian/85 to-transparent to-65% lg:block" /></div>
        <div className="wrap relative py-14 lg:py-40">
          <div className="max-w-[30rem]">
            <h2 className="arrive display text-[clamp(2.25rem,5vw,5rem)]">Thinking of selling?</h2>
            <p className="mt-5 text-lg text-stone">Tell us what you drive and how you&rsquo;ve kept it. We&rsquo;ll go through the details and get back to you with a valuation.</p>
            <form action="/sell" className="mt-8 grid gap-4 text-ivory sm:grid-cols-2">
              <div className="field"><label htmlFor="home-make">Brand</label><input id="home-make" name="make" className="input" autoComplete="off" /></div>
              <div className="field"><label htmlFor="home-model">Model</label><input id="home-model" name="model" className="input" autoComplete="off" /></div>
              <button className="button sm:col-span-2">Get my valuation</button>
            </form>
          </div>
        </div>
      </section>

      <section className="sheet on-light bg-ivory py-20 lg:py-32">
        <div className="wrap grid items-center gap-12 lg:grid-cols-2 lg:gap-24">
          <div className="fill relative aspect-[4/3] overflow-clip lg:aspect-[5/4]"><div className="fill-photo absolute inset-0"><Photo file="/photos/ownership.jpg" alt="Aston Martin on an open road at sunset" sizes="(min-width: 64rem) 50vw, 100vw" /></div></div>
          <div>
            <h2 className="arrive display text-[clamp(2.25rem,5vw,5rem)]">When does your insurance run out?</h2>
            <p className="mt-5 max-w-[34rem] text-lg">Most of us have to go and look. Add your car to My garage and you can see the days left on insurance, PUC and the next service, with reminders for your calendar.</p>
            <div className="mt-8 flex flex-wrap gap-x-8 gap-y-4"><Link href="/garage" className="button">Open my garage</Link><Link href="/track" className="link self-center">Track a request</Link></div>
          </div>
        </div>
      </section>

      <section className="bg-obsidian py-20 text-ivory lg:py-28">
        <div className="wrap flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="arrive display text-[clamp(2.25rem,5vw,5rem)]">Ask us anything</h2>
            <p className="mt-4 max-w-[34rem] text-lg text-stone">{business.address || "About a car, a strange noise, or that restoration you keep putting off. Leave your number and we'll get back to you."}</p>
            {business.hours && <p className="mt-1 text-stone">{business.hours}</p>}
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/contact" className="button">Contact us</Link>
            {chat && <a href={chat} className="button line">WhatsApp</a>}
            {business.mapUrl && <a href={business.mapUrl} className="button line">Directions</a>}
          </div>
        </div>
      </section>
    </>
  );
}
