import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/site/PageHead";

export const metadata: Metadata = { title: "Privacy", alternates: { canonical: "/privacy" } };

export default function Privacy() {
  return (
    <>
      <PageHead title="Privacy" back={["/", "Home"]} />
      <div className="on-dark bg-obsidian py-10 lg:py-16"><div className="wrap"><div className="prose-page">
        <p>This page explains what MOTRAVEX AUTOMOTIVE collects through this website and why.</p>
        <h2>What you give us</h2>
        <p>When you send an enquiry, book a service or ask for a valuation we store your name, mobile number, email if you add one, the details of your car, your message and any photos you upload. We use them to deal with your request and to keep a record of work done on your car.</p>
        <h2>Signing in</h2>
        <p>You can sign in with your mobile number, or with Google once you have confirmed your number. If you use Google, we receive your name, your email address and an ID that Google gives your account. We keep the ID so we can recognise you next time. We never see your Google password.</p>
        <h2>Your location</h2>
        <p>For a home visit you may choose to share your location. We keep the spot with the booking so our technician can find the car. To suggest an address, the location is also looked up on OpenStreetMap. Nothing is shared unless you press the button.</p>
        <h2>WhatsApp and reminders</h2>
        <p>We send service reminders on WhatsApp only if you tick the box asking for them. Tell us if you want them to stop.</p>
        <h2>Cookies</h2>
        <p>We use a few, and none are for advertising:</p>
        <ul><li>One remembers the requests made from this device, so you can open them again.</li><li>Three remember the cars you save, compare and look at, for your garage page.</li><li>One remembers which cars were on the site when you last came, so we can point out new ones.</li><li>One keeps you signed in, if you sign in with your mobile number, and one remembers the number for the ten minutes while you type the code.</li><li>One keeps our staff signed in to the admin area.</li></ul>
        <p>To stop abuse of the forms we also keep a scrambled form of your internet address for up to a day.</p>
        <h2>Counting visits</h2>
        <p>We count which pages are opened, on what kind of device, and which site a visitor came from. Visitors are told apart by a scrambled mark that changes every day, so nobody can be recognised from one day to the next, and nothing is shared with advertisers.</p>
        <h2>Who handles the data</h2>
        <p>The site runs on Vercel, the database on Neon and photos are stored by Cloudinary. Email is sent and received through Resend, and sign-in codes are sent by text message through Fast2SMS. They hold the data for us in order to provide those services. We don&rsquo;t sell your details.</p>
        <h2>Your choices</h2>
        <p>You can ask to see, correct or delete what we hold about you. <Link href="/contact">Contact us</Link> from the number you used, so we know it&rsquo;s you. We may need to keep some records, such as invoices, where the law requires it.</p>
      </div></div></div>
    </>
  );
}
