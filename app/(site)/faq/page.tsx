import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/site/PageHead";
import { Accordion } from "@/components/ui/accordion";

export const metadata: Metadata = { title: "Questions", description: "How viewings, valuations, workshop bookings and reminders work at MOTRAVEX AUTOMOTIVE.", alternates: { canonical: "/faq" } };

const groups = [
  ["Buying", [
    ["Can I see or drive a car before deciding?", "Yes. Open the car's page and choose Request a viewing or test drive. Pick a time that suits you and we'll contact you to confirm it."],
    ["What does Reserved mean?", "Another buyer has put the car on hold. You can still send a question, and we'll contact you if it becomes available again."],
    ["Why does a page say something isn't on record?", "Because we don't have it documented. We'd rather tell you there is a gap than leave you to assume. Ask us and we'll go through what is known."],
  ]],
  ["Selling", [
    ["How do I get a valuation?", "Send the car's details from the Sell your car page. A member of our team looks at them and contacts you. There is no automatic figure."],
    ["Do I need photos?", "No, but they help. A few of the outside, the cabin and any damage give a clearer picture."],
  ]],
  ["Workshop", [
    ["Is my booking confirmed straight away?", "No. It starts as pending. We check the workshop and contact you, and the status on your request page changes to Confirmed."],
    ["Can I cancel?", "Yes, from your request page at any time before the car is in the workshop. You need your reference and mobile number."],
    ["What will it cost?", "That depends on the car and the work, so we quote for yours before anything starts."],
  ]],
  ["Your details", [
    ["Do I need an account?", "No. Your reference and mobile number are enough to follow a request."],
    ["Will you message me on WhatsApp?", "Only about your request, unless you tick the box asking for updates and service reminders. Tell us any time if you want them to stop."],
  ]],
] as const;

export default function Faq() {
  return (
    <>
      <PageHead title="Questions" back={["/", "Home"]} />
      <div className="on-dark bg-obsidian py-12 lg:py-20"><div className="wrap grid gap-16">
        {groups.map(([title, items]) => <section key={title} className="grid gap-6 lg:grid-cols-[1fr_2.4fr] lg:gap-20"><h2 className="heading text-2xl">{title}</h2><Accordion items={items.map(([q, a]) => ({ q, a }))} /></section>)}
        <p className="text-lg">Something else? <Link href="/contact" className="link">Ask us</Link></p>
      </div></div>
    </>
  );
}
