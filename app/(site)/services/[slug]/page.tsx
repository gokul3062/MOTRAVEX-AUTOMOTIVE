import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Photo } from "@/components/Photo";
import { Letters } from "@/components/site/Words";
import { Compare } from "@/components/site/Compare";
import { Crumbs } from "@/components/site/Crumbs";
import { messages, siteUrl, whatsappLink } from "@/lib/business";
import { rupees } from "@/lib/format";
import { listServices, serviceBySlug } from "@/lib/services";

export const revalidate = 300;
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/services/[slug]">): Promise<Metadata> {
  const s = await serviceBySlug((await params).slug);
  return s ? { title: s.name, description: s.summary, alternates: { canonical: `/services/${s.slug}` } } : { title: "Service not found" };
}

export default async function ServicePage({ params }: PageProps<"/services/[slug]">) {
  const { slug } = await params;
  const [s, all] = await Promise.all([serviceBySlug(slug), listServices()]);
  if (!s) notFound();
  const chat = whatsappLink(messages.service({ name: s.name, url: `${siteUrl}/services/${s.slug}` }));
  const book = <Link href={`/book?service=${s.slug}`} className="button">Book {s.name.toLowerCase()}</Link>;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "Service", name: s.name, description: s.summary, provider: { "@type": "AutoRepair", name: "MOTRAVEX AUTOMOTIVE", url: siteUrl } }).replace(/</g, "\\u003c") }} />
      <div className="bg-obsidian text-ivory lg:grid lg:min-h-[38rem] lg:grid-cols-2">
        <div className="wrap flex flex-col justify-center py-12 lg:max-w-none lg:pr-16 lg:py-20">
          <Crumbs trail={[["/services", "All services"]]} here={s.name} />
          <h1 className="display mt-10 text-[clamp(2.125rem,4.2vw,3.75rem)]"><Letters text={s.name} now /></h1>
          <p className="mt-5 max-w-[34rem] text-lg text-stone">{s.summary}</p>
          <div className="mt-8 flex flex-wrap gap-3">{book}{chat && <a href={chat} className="button line">Ask on WhatsApp</a>}</div>
        </div>
        {s.image && <div className="page-photo relative aspect-[4/3] overflow-clip lg:aspect-auto"><div className="page-push absolute inset-0"><Photo file={s.image} alt="" sizes="(min-width: 64rem) 50vw, 100vw" eager /></div></div>}
      </div>
      <div className="on-dark bg-obsidian py-16 lg:py-24">
        <div className="wrap grid gap-14 lg:grid-cols-[1.1fr_1fr] lg:gap-24">
          <div>
            <p className="max-w-[38rem] whitespace-pre-line text-xl">{s.description}</p>
            <dl className="mt-10 grid max-w-[38rem] border-t border-rule">
              <div className="flex justify-between gap-8 border-b border-line py-4"><dt className="text-muted">Time needed</dt><dd className="text-right font-medium">{s.duration || "Depends on the car. We'll tell you when we confirm."}</dd></div>
              <div className="flex justify-between gap-8 border-b border-line py-4"><dt className="text-muted">Price</dt><dd className="figures text-right font-medium">{s.price_from !== null ? `From ${rupees(s.price_from)}` : "Quoted for your car before work starts"}</dd></div>
            </dl>
          </div>
          {s.includes.length > 0 && <div><h2 className="heading text-2xl">What&rsquo;s included</h2><ul className="mt-5 border-t border-rule">{s.includes.map((x) => <li key={x} className="border-b border-line py-4">{x}</li>)}</ul></div>}
        </div>
      </div>
      {s.before_image && s.after_image && (
        <div className="on-green py-16 lg:py-24"><div className="wrap"><h2 className="display mb-8 text-[clamp(1.875rem,3.2vw,2.75rem)]">Before and after</h2><Compare before={s.before_image} after={s.after_image} className="aspect-[4/5] sm:aspect-[16/10]" /></div></div>
      )}
      <div className="bg-obsidian py-16 text-ivory lg:py-20">
        <div className="wrap flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
          <div><h2 className="heading text-2xl">Other work we do</h2><ul className="mt-5 flex flex-wrap gap-x-8 gap-y-3">{all.filter((x) => x.id !== s.id).map((x) => <li key={x.id}><Link href={`/services/${x.slug}`} className="link">{x.name}</Link></li>)}</ul></div>
          <div className="shrink-0">{book}</div>
        </div>
      </div>
    </>
  );
}
