import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { CarPager } from "@/components/site/CarPager";
import { Crumbs } from "@/components/site/Crumbs";
import { Finance } from "@/components/site/Finance";
import { CompareButton, SaveButton } from "@/components/site/SaveButton";
import { VehicleCard } from "@/components/site/VehicleCard";
import { Viewed } from "@/components/site/Viewed";
import { Viewer } from "@/components/viewer/Viewer";
import { business, messages, siteUrl, whatsappLink } from "@/lib/business";
import { openDays } from "@/lib/dates";
import { day, km, priceText, rupees } from "@/lib/format";
import { isLocal, photoUrl } from "@/lib/media-url";
import { STATES } from "@/lib/options";
import { relatedVehicles, vehicleBySlug, vehicleHistory, vehicleMedia, vehicleName, vehicleNeighbours } from "@/lib/vehicles";
import { EnquiryForm } from "./EnquiryForm";

export const revalidate = 300;
/** Built when first visited, then kept and refreshed. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/cars/[slug]">): Promise<Metadata> {
  const v = await vehicleBySlug((await params).slug);
  if (!v) return { title: "Car not found" };
  return {
    title: `${v.year} ${vehicleName(v)} ${v.variant}`,
    description: `${v.year} ${vehicleName(v)} ${v.variant}, ${km(v.km)}, ${v.fuel}, ${v.transmission}. ${priceText(v.price)}.`,
    alternates: { canonical: `/cars/${v.slug}` },
    ...(v.demo && { robots: { index: false } }),
    ...(v.cover && { openGraph: { images: [isLocal(v.cover) ? v.cover : photoUrl(v.cover, 960)] } }),
  };
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return <section className="border-t border-rule py-9"><h2 className="heading mb-5 text-2xl">{title}</h2>{children}</section>;
}
const Missing = ({ children }: { children: ReactNode }) => <p className="text-muted">{children}</p>;

export default async function VehiclePage({ params }: PageProps<"/cars/[slug]">) {
  const v = await vehicleBySlug((await params).slug);
  if (!v) notFound();
  const [media, history, related, near] = await Promise.all([vehicleMedia(v.id), vehicleHistory(v.id), relatedVehicles(v), vehicleNeighbours(v.id)]);
  const name = vehicleName(v);
  const full = `${v.year} ${name} ${v.variant}`.trim();
  const chat = whatsappLink(messages.car({ name: full, details: [priceText(v.price), km(v.km), v.fuel, v.transmission].filter(Boolean).join(" · "), url: `${siteUrl}/cars/${v.slug}` }));
  const reserved = v.status === "reserved";
  const row = (label: string, value: ReactNode) => value !== null && value !== "" && value !== false && <div key={label} className="flex justify-between gap-6 border-b border-line py-3"><dt className="text-muted">{label}</dt><dd className="figures text-right font-medium">{value}</dd></div>;
  return (
    <>
      {!v.demo && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org", "@type": "Car", name: full, brand: { "@type": "Brand", name: v.make }, model: v.model, vehicleModelDate: String(v.year), bodyType: v.body, color: v.colour || undefined,
          itemCondition: "https://schema.org/UsedCondition", mileageFromOdometer: { "@type": "QuantitativeValue", value: v.km, unitCode: "KMT" }, fuelType: v.fuel, vehicleTransmission: v.transmission,
          image: media.filter((m) => m.kind === "exterior").slice(0, 4).map((m) => (isLocal(m.file) ? siteUrl + m.file : photoUrl(m.file, 1600))),
          ...(v.price !== null && { offers: { "@type": "Offer", price: v.price, priceCurrency: "INR", availability: `https://schema.org/${reserved ? "LimitedAvailability" : "InStock"}`, url: `${siteUrl}/cars/${v.slug}`, seller: { "@type": "AutoDealer", name: business.name } } }),
        }).replace(/</g, "\\u003c") }} />
      )}
      <Viewed id={v.id} price={v.price} />
      <div className="on-dark bg-obsidian">
        <div className="bg-obsidian text-ivory">
          <div className="wrap pb-10 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-line pb-5">
              <Crumbs trail={[["/cars", "All cars"], [`/cars?make=${encodeURIComponent(v.make)}`, v.make]]} here={v.model} />
              {near && <CarPager {...near} />}
            </div>
            <div className="mb-7 mt-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
              <div><h1 className="display text-[clamp(2rem,4.2vw,3.75rem)]">{name}</h1><p className="mt-2 text-lg text-stone">{[v.year, v.variant].filter(Boolean).join(" ")}</p></div>
              <div className="lg:text-right"><p className="heading figures text-2xl lg:text-3xl">{priceText(v.price)}</p><p className={reserved ? "font-semibold text-danger" : "text-stone"}>{reserved ? "Reserved for another buyer" : "Available"}</p></div>
            </div>
            {v.demo && <p className="mb-6 border-l-2 border-champagne pl-4 text-stone">Demo listing. The figures are examples and this car is not for sale.</p>}
            <Viewer id={v.id} name={name} media={media} />
          </div>
        </div>

        <div className="wrap grid gap-x-20 pt-12 lg:grid-cols-[1fr_22rem] lg:pt-16">
          <div className="min-w-0">
            <dl className="mb-10 grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-4">
              {([["Year", v.year], ["Driven", km(v.km)], ["Fuel", v.fuel], ["Gearbox", v.transmission]] as const).map(([k, x]) => <div key={k}><dt className="text-muted">{k}</dt><dd className="heading figures text-xl">{x}</dd></div>)}
            </dl>
            {v.overview && <Block title="Overview"><p className="max-w-[44rem] whitespace-pre-line text-lg">{v.overview}</p></Block>}
            <Block title="Specification">
              <dl className="grid gap-x-12 sm:grid-cols-2">
                {row("Body", v.body)}{row("Engine", v.engine)}{row("Power", v.power_bhp && `${v.power_bhp} bhp`)}{row("Torque", v.torque_nm && `${v.torque_nm} Nm`)}
                {row("Drive", v.drivetrain)}{row("Seats", v.seats)}{row("Colour", v.colour)}{row("Interior", v.interior)}
              </dl>
            </Block>
            {v.price !== null && <Block title="What it costs a month"><Finance price={v.price} /></Block>}
            <Block title="Registration and ownership">
              {v.registered || v.state || v.owners !== null || v.insurance_until || v.emission
                ? <dl className="grid gap-x-12 sm:grid-cols-2">{row("Registered in", STATES[v.state] ?? "")}{row("Registration", v.registered)}{row("Owner", v.owners !== null && v.owners > 0 && `${["", "1st", "2nd", "3rd"][v.owners] ?? `${v.owners}th`} owner`)}{row("Insurance until", v.insurance_until && day(v.insurance_until))}{row("Emission standard", v.emission)}</dl>
                : <Missing>Not on record yet. Ask us, and we&rsquo;ll check the papers with you.</Missing>}
            </Block>
            <Block title="Condition and inspection">
              {v.condition || v.inspection
                ? <div className="grid max-w-[44rem] gap-4 whitespace-pre-line">{v.condition && <p>{v.condition}</p>}{v.inspection && <p>{v.inspection}</p>}</div>
                : <Missing>No inspection has been recorded for this car. You&rsquo;re welcome to view it, or bring someone you trust to look it over.</Missing>}
            </Block>
            <Block title="Service history">
              {history.length > 0
                ? <ol>{history.map((h) => <li key={h.id} className="grid gap-x-8 border-b border-line py-3 sm:grid-cols-[9rem_7rem_1fr]"><span className="figures">{day(h.done_on)}</span><span className="figures text-muted">{h.km !== null && km(h.km)}</span><span>{h.work}</span></li>)}</ol>
                : <Missing>No service records are on file for this car.</Missing>}
            </Block>
            {v.warranty && <Block title="Warranty"><p className="max-w-[44rem] whitespace-pre-line">{v.warranty}</p></Block>}
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-28 border border-rule p-7">
              <p className="heading text-xl">{name}</p>
              <p className="display figures mt-3 text-3xl">{priceText(v.price)}</p>
              {v.price !== null && <p className="figures mt-1 text-muted">{rupees(v.price)}</p>}
              <div className="mt-6 grid gap-3">
                <a href="#enquire" className="button">Enquire now</a>
                {!reserved && <a href="#viewing" className="button line">Request a viewing or test drive</a>}
                {chat && <a href={chat} className="button line">Enquire on WhatsApp</a>}
              </div>
              <div className="mt-6 flex gap-7"><SaveButton id={v.id} name={name} price={v.price} /><CompareButton id={v.id} name={name} /></div>
            </div>
          </aside>
        </div>

        <div className="sticky bottom-0 z-30 flex items-center gap-3 border-t border-line bg-obsidian px-5 py-3 text-ivory max-xs:gap-2 max-xs:px-4 lg:hidden">
          <p className="min-w-0 grow leading-tight"><strong className="heading figures block whitespace-nowrap">{priceText(v.price)}</strong><SaveButton id={v.id} name={name} price={v.price} className="py-1 text-[0.9375rem]" /></p>
          {chat && <a href={chat} className="button line px-4 max-xs:px-2.5 max-xs:text-[0.9375rem]">WhatsApp</a>}
          <a href="#enquire" className="button whitespace-nowrap px-5 max-xs:px-3 max-xs:text-[0.9375rem]">Enquire<span className="max-[22rem]:sr-only"> now</span></a>
        </div>
      </div>

      <section className="on-green py-16 lg:py-24" id="enquire">
        <div id="viewing" className="wrap grid scroll-mt-24 gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-24">
          <div>
            <h2 className="display text-[clamp(1.875rem,3.2vw,2.75rem)]">Ask about this car</h2>
            <p className="mt-4 max-w-md text-lg text-muted">{reserved ? "It's reserved at the moment. Leave a message and we'll contact you if that changes." : "Send a question or ask for a time to see it. We'll reply on the number you leave."}</p>
          </div>
          <EnquiryForm slug={v.slug} vehicleId={v.id} days={openDays()} slots={business.slots} canView={!reserved} />
        </div>
      </section>

      {related.length > 0 && (
        <section className="on-dark bg-obsidian py-16 lg:py-24">
          <div className="wrap"><h2 className="display mb-10 text-[clamp(1.875rem,3.2vw,2.75rem)]">You might also like</h2><div className="grid gap-x-8 gap-y-14 md:grid-cols-2 xl:grid-cols-3">{related.map((r) => <VehicleCard key={r.id} v={r} sizes="(min-width: 80rem) 30vw, (min-width: 48rem) 48vw, 100vw" />)}</div></div>
        </section>
      )}
    </>
  );
}
