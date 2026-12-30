import type { Metadata } from "next";
import Link from "next/link";
import { Photo } from "@/components/Photo";
import { Stages } from "@/components/site/Stages";
import { Letters, Lit } from "@/components/site/Words";

export const metadata: Metadata = { title: "About", description: "MOTRAVEX AUTOMOTIVE buys and sells pre-owned luxury cars, and services, details and restores them.", alternates: { canonical: "/about" } };

const link = (href: string, label: string) => <Link href={href} className="link">{label}</Link>;
const parts = [
  { title: "Buying and selling", text: "Pre-owned luxury cars, with the price and kilometres on every page. If we don't have a paper for something, the page tells you that too.", photo: "/photos/sell.jpg", action: link("/cars", "See the cars") },
  { title: "Servicing and repair", text: "From an oil change to a gearbox that hesitates. We show you what we found and agree the cost before we do anything extra.", photo: "/photos/mechanical-repairs.jpg", action: link("/services", "See the workshop") },
  { title: "Detailing and restoration", text: "Swirl marks polished out, leather cleaned, or an old favourite brought back to life. Big jobs go in stages, and you approve each one.", photo: "/photos/restoration.jpg", action: link("/services/restoration", "About restoration") },
];

export default function About() {
  return (
    <div className="bg-obsidian text-ivory">
      <section className="relative flex min-h-[78svh] flex-col justify-end overflow-clip lg:min-h-[calc(100svh-4.75rem)]">
        <div className="page-push absolute inset-0"><Photo file="/photos/showroom.jpg" alt="A row of luxury cars" sizes="100vw" eager /></div>
        <div className="absolute inset-0 bg-linear-to-t from-obsidian via-obsidian/55 via-45% to-obsidian/20" />
        <div className="wrap relative pb-14 pt-32 lg:pb-20"><h1 className="display text-[clamp(1.6rem,6vw,6.5rem)]"><Letters text="We sell you the car." now /><Letters text="Then we look after it." now /></h1></div>
      </section>
      <section className="sheet on-green py-32 lg:py-52"><div className="wrap">
        <Lit className="display max-w-[30ch] text-[clamp(1.6rem,3.6vw,3.75rem)] !leading-[1.2]" text="Handing over the keys is the easy part. We’d like to be the people you still call years later, when something rattles." />
      </div></section>
      <section className="on-dark wrap grid gap-12 py-20 lg:grid-cols-[1fr_1.35fr] lg:gap-24 lg:py-32">
        <div className="lg:sticky lg:top-32 lg:self-start"><h2 className="arrive display text-[clamp(2.25rem,5vw,5rem)]">What we do</h2><Link href="/contact" className="button mt-8">Contact us</Link></div>
        <Stages items={parts} />
      </section>
    </div>
  );
}
