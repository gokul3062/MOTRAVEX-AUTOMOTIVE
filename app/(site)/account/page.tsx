import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { ActionForm, Check, Input, Submit } from "@/components/form";
import { PageHead } from "@/components/site/PageHead";
import { GoogleButton } from "@/components/site/GoogleButton";
import { RequestList } from "@/components/site/RequestList";
import { currentCustomer, heldGoogle } from "@/lib/account";
import { type Customer, customerVehicleHistory, customerVehicles } from "@/lib/customers";
import { day, km } from "@/lib/format";
import { googleClientId } from "@/lib/google";
import { accountRequests } from "@/lib/my-requests";
import { codesAvailable, smsReaches } from "@/lib/sms";
import { normalizePhone } from "@/lib/validate";
import { changeNumber, checkCode, checkReference, continueWithPhone, forgetGoogle, saveMyDetails, sendAgain, signOut, useReference } from "./actions";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

/** +91 98765 43210 */
const spaced = (phone: string) => phone.replace(/^\+91(\d{5})(\d{5})$/, "+91 $1 $2");
const title = "display mb-7 text-[clamp(1.625rem,2.8vw,2.375rem)]";

export default async function Account({ searchParams }: PageProps<"/account">) {
  const [me, { next }, jar, google] = await Promise.all([currentCustomer(), searchParams, cookies(), heldGoogle()]);
  if (me) return <Signed me={me} />;
  const back = typeof next === "string" ? next : "";
  // Step two, once a number is in: "code:+9198…" or "ref:+9198…".
  const [how, raw] = jar.get("mx_signin")?.value.split(":") ?? [];
  const phone = normalizePhone(raw ?? "");
  const step = phone && how === "code" && codesAvailable(phone) ? "code" : phone && how === "ref" ? "ref" : "number";
  const clientId = googleClientId();
  const hidden = <input type="hidden" name="next" value={back} />;
  const others = (
    <div className="flex flex-wrap items-start gap-x-8 gap-y-4 border-t border-line pt-6">
      {step === "code" && <ActionForm action={sendAgain} className="gap-3"><Submit link pendingText="Sending…">Send a new code</Submit></ActionForm>}
      {step === "code" && <form action={useReference}><button className="link">Use a reference instead</button></form>}
      {step === "ref" && codesAvailable(phone!) && <ActionForm action={sendAgain} className="gap-3"><Submit link pendingText="Sending…">Text me a code instead</Submit></ActionForm>}
      <form action={changeNumber}><button className="link">Use another number</button></form>
    </div>
  );
  return (
    <>
      <PageHead title={google ? `Welcome, ${google.name.split(" ")[0] || "and thank you"}` : "Sign in"} here="Sign in" photo="/photos/hero-lit.jpg" back={["/", "Home"]}>
        {google ? "One more step, only this once: confirm your mobile number, so we can show the bookings made with it. Next time, Google is all you need." : <>See every booking, enquiry and your car&rsquo;s service record, on any device. There&rsquo;s no password.</>}
      </PageHead>
      <div className="on-dark bg-obsidian py-12 lg:py-16">
        <div className="wrap grid gap-16 lg:grid-cols-[26rem_1fr] lg:gap-24">
          {step === "code" ? (
            <div className="grid content-start gap-8">
              <ActionForm action={checkCode}>
                {hidden}
                <p className="text-lg">We&rsquo;ve sent a six-digit code to <strong className="figures whitespace-nowrap font-semibold">{spaced(phone!)}</strong>. It works for 10 minutes.</p>
                <Input name="code" label="Code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} autoFocus className="input figures max-w-[13rem] text-2xl tracking-[0.45em]"
                  hint={smsReaches(phone!) ? undefined : "Text messages aren't set up for this number yet, so the code is shown in the terminal running the site."} />
                <Submit className="justify-self-start" pendingText="Checking…">Sign in</Submit>
              </ActionForm>
              {others}
            </div>
          ) : step === "ref" ? (
            <div className="grid content-start gap-8">
              <ActionForm action={checkReference}>
                {hidden}
                <p className="text-lg">Enter any reference we gave you for <strong className="figures whitespace-nowrap font-semibold">{spaced(phone!)}</strong>.</p>
                <Input name="ref" label="Reference" placeholder="MXB-7K2P9Q" autoComplete="off" autoCapitalize="characters" autoFocus hint="It's on the page you saw after sending a request, and in any email from us." />
                <Submit className="justify-self-start" pendingText="Checking…">Sign in</Submit>
              </ActionForm>
              {others}
              {!codesAvailable(phone!) && <p className="-mt-4 text-muted">No reference yet? You&rsquo;ll get one when you <Link href="/book" className="link text-fg">book a service</Link> or send us an enquiry.</p>}
            </div>
          ) : (
            <div className="grid content-start gap-8">
              {clientId && !google && (
                <>
                  <GoogleButton clientId={clientId} next={back} />
                  <p aria-hidden className="flex items-center gap-4 text-[0.9375rem] text-muted before:h-px before:grow before:bg-line after:h-px after:grow after:bg-line">or</p>
                </>
              )}
              <ActionForm action={continueWithPhone}>
                {hidden}
                <Input name="phone" label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" autoFocus={!!google} hint="The number you gave us when you booked or enquired." />
                <Submit className="justify-self-start" pendingText="One moment…">Continue</Submit>
              </ActionForm>
              {google && <form action={forgetGoogle} className="border-t border-line pt-6"><span className="text-muted">Not {google.email || "you"}? </span><button className="link">Start again</button></form>}
            </div>
          )}
          <div className="grid content-start gap-8">
            <dl className="border-t border-rule">
              {[["Every request", "Bookings, viewings, valuations and messages, with where each one stands."], ["Your car's record", "Work we've done, and when the next service is due."], ["Quicker forms", "Your name and number are filled in for you."]].map(([k, v]) => (
                <div key={k} className="grid gap-x-8 border-b border-line py-4 sm:grid-cols-[11rem_1fr]"><dt className="font-semibold">{k}</dt><dd className="text-muted">{v}</dd></div>
              ))}
            </dl>
            <p className="text-muted">You never need an account to book or enquire. <Link href="/track" className="link text-fg">Follow a request with its reference</Link></p>
          </div>
        </div>
      </div>
    </>
  );
}

async function Signed({ me }: { me: Customer }) {
  const [requests, cars] = await Promise.all([accountRequests(me.id), customerVehicles(me.id)]);
  const histories = await Promise.all(cars.map((c) => customerVehicleHistory(c.id)));
  const [open, past] = [requests.filter((r) => r.open), requests.filter((r) => !r.open)];
  return (
    <>
      <PageHead title={me.name ? `Hello, ${me.name.split(" ")[0]}` : "Your account"} here="Your account" back={["/", "Home"]}>
        Signed in as <span className="figures whitespace-nowrap">{spaced(me.phone)}</span>.
      </PageHead>
      <div className="on-dark bg-obsidian py-12 lg:py-16"><div className="wrap grid gap-16 lg:grid-cols-[1.45fr_1fr] lg:gap-24">
        <div className="grid min-w-0 content-start gap-20">
          <section>
            <h2 className={title}>In progress</h2>
            {open.length ? <RequestList requests={open} />
              : <div><p className="text-lg">Nothing in progress.</p><div className="mt-6 flex flex-wrap gap-3"><Link href="/book" className="button">Book a service</Link><Link href="/cars" className="button line">Explore cars</Link></div></div>}
          </section>
          <section>
            <h2 className={title}>Your cars</h2>
            {cars.length ? (
              <ul className="grid gap-12">{cars.map((c, i) => {
                const due = [c.next_service_on && `on ${day(c.next_service_on)}`, c.next_service_km && `at ${km(c.next_service_km)}`].filter(Boolean).join(" or ");
                const book = `/book?${new URLSearchParams({ make: c.make, model: c.model, registration: c.registration })}`;
                return (
                  <li key={c.id}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 border-b border-rule pb-3">
                      <h3 className="heading text-2xl">{[c.year, c.make, c.model].filter(Boolean).join(" ")}</h3>
                      <span className="figures text-muted">{[c.registration, c.km !== null && km(c.km)].filter(Boolean).join(" · ")}</span>
                    </div>
                    {due && <p className="mt-4 border-l-2 border-champagne pl-4">Next service due {due}.</p>}
                    {histories[i].length ? (
                      <ol className="mt-2">{histories[i].map((h) => (
                        <li key={h.id} className="grid gap-x-8 border-b border-line py-3 sm:grid-cols-[9rem_7rem_1fr]"><span className="figures">{day(h.done_on)}</span><span className="figures text-muted">{h.km !== null && km(h.km)}</span><span className="whitespace-pre-line">{h.work}</span></li>
                      ))}</ol>
                    ) : <p className="mt-4 text-muted">Work we do on this car will be listed here.</p>}
                    <Link href={book} className="link mt-5">Book a service for this car</Link>
                  </li>
                );
              })}</ul>
            ) : <p className="text-lg">Cars you book in with us will be listed here, with the work we&rsquo;ve done on them.</p>}
          </section>
          {past.length > 0 && <section><h2 className={title}>Earlier</h2><RequestList requests={past} /></section>}
        </div>
        <aside className="grid content-start gap-10">
          <div className="cut bg-graphite p-7 [--cut:1.75rem] lg:p-9">
            <h2 className="heading text-2xl">Your details</h2>
            {!me.name && <p className="mt-2 text-muted">What should we call you?</p>}
            <ActionForm action={saveMyDetails} className="mt-6">
              <Input name="name" label="Your name" autoComplete="name" defaultValue={me.name} />
              <Input name="email" label="Email" type="email" autoComplete="email" defaultValue={me.email} optional />
              <Check name="whatsapp" label="Send me updates and service reminders on WhatsApp" defaultChecked={me.whatsapp_opt_in} />
              <Submit className="justify-self-start" pendingText="Saving…">Save</Submit>
            </ActionForm>
          </div>
          <div className="grid justify-items-start gap-4">
            <Link href="/garage" className="link">My garage: saved cars and insurance dates</Link>
            <form action={signOut}><button className="link">Sign out</button></form>
          </div>
        </aside>
      </div></div>
    </>
  );
}
