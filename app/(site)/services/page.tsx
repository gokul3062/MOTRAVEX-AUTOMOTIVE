import type { Metadata } from "next";
import Link from "next/link";
import { Photo } from "@/components/Photo";
import { PageHead } from "@/components/site/PageHead";
import { cn } from "@/lib/cn";
import { shortRupees } from "@/lib/format";
import { listServices } from "@/lib/services";

export const metadata: Metadata = { title: "Servicing, repairs and detailing", description: "Servicing, mechanical repairs, diagnostics, detailing, paint correction, ceramic coating and restoration for luxury cars.", alternates: { canonical: "/services" } };
export const revalidate = 300;

export default async function Services() {
  const services = await listServices();
  return (
    <>
      <PageHead title="The workshop" photo="/photos/mechanical-repairs.jpg">Not sure what your car needs? Tell us what you hear, see or feel, and we&rsquo;ll find it. If you already know, pick the job and a time.</PageHead>
      <div className="on-dark bg-obsidian pb-20 lg:pb-28">
        <ul className="wrap">
          {services.map((s, i) => (
            <li key={s.id} className="border-b border-line py-10 lg:py-14">
              <article className="group relative grid items-center gap-7 lg:grid-cols-12 lg:gap-16">
                <div className={cn("unveil relative aspect-[3/2] overflow-clip bg-line lg:col-span-6", i % 2 && "lg:order-2")}>{s.image && <Photo file={s.image} alt="" sizes="(min-width: 64rem) 48vw, 100vw" eager={i === 0} className="transition-transform duration-[900ms] ease-glide group-hover:scale-[1.03]" />}</div>
                <div className="arrive lg:col-span-6">
                  <h2 className="display text-[clamp(1.75rem,3vw,2.5rem)]"><Link href={`/services/${s.slug}`} className="after:absolute after:inset-0">{s.name}</Link></h2>
                  <p className="mt-4 max-w-[34rem] text-lg">{s.summary}</p>
                  {(s.duration || s.price_from !== null) && <p className="figures mt-3 text-muted">{[s.duration, s.price_from !== null && `from ${shortRupees(s.price_from)}`].filter(Boolean).join(", ")}</p>}
                  <div className="mt-6 flex gap-7"><span className="link">What&rsquo;s included</span><Link href={`/book?service=${s.slug}`} className="link relative z-10">Book</Link></div>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
