import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ActionForm, ContactFields, Input, Submit, Textarea } from "@/components/form";
import { PageHead } from "@/components/site/PageHead";
import { business, mailLink, messages, phoneText, whatsappLink } from "@/lib/business";
import { contactUs } from "../actions";

export const metadata: Metadata = { title: "Contact", description: "Ask MOTRAVEX AUTOMOTIVE about a car, a repair or a restoration.", alternates: { canonical: "/contact" } };

export default function Contact() {
  const chat = whatsappLink(messages.general());
  const ways = ([
    ["Phone", business.phone && <a className="link" href={`tel:${business.phone.replace(/\s/g, "")}`}>{business.phone}</a>], ["WhatsApp", chat && <a className="link figures" href={chat}>{phoneText(business.whatsapp)}</a>],
    ["Email", business.email && <a className="link" href={mailLink()!}>{business.email}</a>], ["Address", business.address && <>{business.address}{business.mapUrl && <a className="link ml-4" href={business.mapUrl}>Directions</a>}</>], ["Hours", business.hours],
  ] as [string, ReactNode][]).filter(([, v]) => v);
  return (
    <>
      <PageHead title="Contact us" photo="/photos/sell.jpg" back={["/", "Home"]}>A question about a car, a strange noise, or an old car you&rsquo;d like to bring back? Leave your number and we&rsquo;ll get back to you.</PageHead>
      <div className="on-dark bg-obsidian py-12 lg:py-20">
        <div className="wrap grid gap-16 lg:grid-cols-[1.3fr_1fr] lg:gap-24">
          <ActionForm action={contactUs}><Input name="subject" label="What is it about?" optional /><Textarea name="message" label="Your message" rows={5} /><ContactFields /><Submit className="justify-self-start">Send message</Submit></ActionForm>
          <div>
            {ways.length > 0 && <dl className="mb-12 border-t border-rule">{ways.map(([k, v]) => <div key={k} className="border-b border-line py-4"><dt className="text-muted">{k}</dt><dd className="mt-1 text-lg">{v}</dd></div>)}</dl>}
            <h2 className="heading text-2xl">Quicker routes</h2>
            <ul className="mt-5 grid justify-items-start gap-4"><li><Link href="/book" className="link">Book a service</Link></li><li><Link href="/sell" className="link">Request a valuation</Link></li><li><Link href="/track" className="link">Check an earlier request</Link></li><li><Link href="/faq" className="link">Common questions</Link></li></ul>
          </div>
        </div>
      </div>
    </>
  );
}
