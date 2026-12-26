import type { Metadata } from "next";
import Link from "next/link";
import { Photo } from "@/components/Photo";
import { Reveal } from "@/components/site/Reveal";

export const metadata: Metadata = { title: "About", description: "MOTRAVEX AUTOMOTIVE buys and sells pre-owned luxury cars, and services, details and restores them.", alternates: { canonical: "/about" } };

const parts = [
  ["Buying and selling", "Pre-owned luxury cars, with the price and kilometres on every page. If we don't have a paper for something, the page tells you that too.", "/cars", "See the cars"],
  ["Servicing and repair", "From an oil change to a gearbox that hesitates. We show you what we found and agree the cost before we do anything extra.", "/services", "See the workshop"],
  ["Detailing and restoration", "Swirl marks polished out, leather cleaned, or an old favourite brought back to life. Big jobs go in stages, and you approve each one.", "/services/restoration", "About restoration"],
] as const;

export default function About() {
  return (
    <>
      <div className="bg-obsidian text-ivory"><div className="wrap py-14 lg:py-24"><h1 className="display max-w-[20ch] text-[clamp(2.25rem,5vw,4.75rem)]">We sell you the car. Then we look after it.</h1></div></div>
      <div className="on-dark bg-obsidian pb-20 lg:pb-32">
        <div className="bg-[linear-gradient(var(--color-obsidian)_50%,transparent_50%)]"><div className="wrap"><Reveal className="relative aspect-[4/3] lg:aspect-[21/9]"><Photo file="/photos/showroom.jpg" alt="A row of luxury cars" sizes="100vw" eager /></Reveal></div></div>
        <div className="wrap mt-16 grid gap-14 lg:mt-24 lg:grid-cols-[1fr_1.6fr] lg:gap-24">
          <p className="arrive text-xl lg:text-2xl lg:leading-snug">Handing over the keys is the easy part. We&rsquo;d like to be the people you still call years later, when something rattles.</p>
          <div>{parts.map(([t, d, href, label]) => <section key={t} className="arrive border-t border-rule py-8 first:pt-6"><h2 className="heading text-2xl">{t}</h2><p className="mt-3 max-w-[38rem] text-lg text-muted">{d}</p><Link href={href} className="link mt-5">{label}</Link></section>)}</div>
        </div>
      </div>
    </>
  );
}
