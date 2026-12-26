import type { Metadata } from "next";
import Link from "next/link";
import { Photo } from "@/components/Photo";
import { QuickVisit } from "@/components/site/Doorstep";
import { listServices } from "@/lib/services";

export const metadata: Metadata = { title: "Car service at your home", description: "Servicing, diagnostics and detailing where your car is parked. Choose the work, a day and a time, and we'll confirm before we set out.", alternates: { canonical: "/home-service" } };
export const revalidate = 300;

const flow = [
  ["Pick the work and a time", "Tell us the address and where the car is parked. It takes a couple of minutes."],
  ["We call you", "To make sure we cover your area, and to agree what the visit costs before anyone sets out."],
  ["We come to the car", "Your request page shows when the technician sets out. Watch us work, or don't. It's up to you."],
  ["It goes on record", "What we did, the kilometres and when it's next due. Handy when you sell the car."],
];

export default async function HomeService() {
  const services = (await listServices()).filter((s) => s.at_home);
  return (
    <>
      <section className="relative flex min-h-[82svh] flex-col justify-end overflow-hidden bg-obsidian text-ivory">
        <div className="hero-photo absolute inset-0"><Photo file="/photos/general-servicing.jpg" alt="" sizes="100vw" eager className="brightness-[0.55]" /></div>
        <div className="absolute inset-0 bg-linear-to-t from-obsidian via-obsidian/65 to-obsidian/25" />
        <div className="wrap relative pb-14 pt-32 lg:pb-20">
          <h1 className="display text-[clamp(2.5rem,7vw,7rem)]"><span className="line-up"><span>The workshop</span></span> <span className="line-up" style={{ "--i": 1 } as React.CSSProperties}><span>comes to you</span></span></h1>
          <div className="rise"><p className="mt-6 max-w-[36rem] text-lg text-stone lg:text-xl">Plenty of jobs don&rsquo;t need a lift. Finish your coffee while we work on the car where it&rsquo;s parked, at home or at the office.</p><div style={{ "--i": 1 } as React.CSSProperties}><QuickVisit services={services.map(({ slug, name }) => ({ slug, name }))} /></div></div>
        </div>
      </section>
      <section className="on-dark bg-obsidian py-20 lg:py-28"><div className="wrap">
        <h2 className="arrive display mb-10 text-[clamp(2rem,4vw,3.75rem)]">What we do at home</h2>
        {services.length ? <ul className="border-t border-rule">{services.map((s) => (
          <li key={s.id} className="border-b border-line"><Link href={`/book?at=home&service=${s.slug}`} className="group grid items-center gap-x-10 gap-y-2 py-6 lg:grid-cols-[1fr_1.3fr_auto] lg:py-8"><span className="heading text-2xl transition-[translate,color] duration-500 ease-glide group-hover:translate-x-3 group-hover:text-accent lg:text-4xl">{s.name}</span><span className="text-lg text-muted">{s.summary}</span><span className="font-semibold text-accent">Book</span></Link></li>))}</ul>
          : <p className="text-lg text-muted">We&rsquo;re not taking home visits at the moment. <Link href="/book" className="link">Book the workshop instead</Link></p>}
        <p className="mt-8 max-w-[44rem] text-muted">Repairs, paint and restoration need the workshop. If we find something at your home that does, we&rsquo;ll tell you what it is before anything is moved.</p>
      </div></section>
      <section className="sheet on-light bg-ivory py-20 lg:py-28"><div className="wrap grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-24">
        <div><h2 className="arrive display text-[clamp(2rem,4vw,3.75rem)]">How a visit goes</h2><Link href="/book?at=home" className="button mt-8">Book a visit</Link></div>
        <ol>{flow.map(([t, d], i) => <li key={t} className="arrive grid grid-cols-[3.5rem_1fr] border-t border-rule py-7 lg:grid-cols-[6rem_1fr]"><span className="display text-4xl text-accent lg:text-5xl">{i + 1}</span><span><strong className="heading block text-xl lg:text-2xl">{t}</strong><span className="mt-2 block max-w-[34rem] text-muted">{d}</span></span></li>)}</ol>
      </div></section>
      <section className="on-dark bg-graphite py-16 lg:py-24"><div className="wrap grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-24">
        <h2 className="arrive display text-[clamp(1.875rem,3.2vw,2.75rem)]">Please have ready</h2>
        <ul className="grid gap-x-12 gap-y-6 text-lg sm:grid-cols-2">{["Room to open the doors and the bonnet", "Permission from your building, if it asks for it", "The car's papers and its key", "A tap and a power point nearby, for detailing"].map((x) => <li key={x} className="border-t border-edge pt-4">{x}</li>)}</ul>
      </div></section>
    </>
  );
}
