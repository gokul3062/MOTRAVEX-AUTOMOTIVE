import type { Metadata } from "next";
import { ActionForm, Input, Submit } from "@/components/form";
import { PageHead } from "@/components/site/PageHead";
import { RequestList } from "@/components/site/RequestList";
import Link from "next/link";
import { currentCustomer } from "@/lib/account";
import { allMyRequests } from "@/lib/my-requests";
import { findRequest } from "../actions";

export const metadata: Metadata = { title: "Track a request", robots: { index: false } };

export default async function Track() {
  const me = await currentCustomer();
  const mine = await allMyRequests(me?.id);
  return (
    <>
      <PageHead title="Track a request" photo="/photos/diagnostics.jpg" back={["/", "Home"]}>Check a booking, viewing, enquiry or valuation with your reference and mobile number.</PageHead>
      <div className="on-dark bg-obsidian py-12 lg:py-16">
        <div className="wrap grid gap-16 lg:grid-cols-[26rem_1fr] lg:gap-24">
          <ActionForm action={findRequest}>
            <Input name="ref" label="Reference" placeholder="MXB-7K2P9Q" autoComplete="off" autoCapitalize="characters" />
            <Input name="phone" label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" />
            <Submit className="justify-self-start" pendingText="Looking…">Find my request</Submit>
            {!me && <p className="mt-3 border-t border-line pt-6 text-muted">Or <Link href="/account?next=/track" className="link text-fg">sign in with your mobile number</Link> to see every request you&rsquo;ve made, on any device.</p>}
          </ActionForm>
          {mine.length > 0 && (
            <div><h2 className="heading text-2xl">{me ? "Your requests" : "On this device"}</h2>
              <div className="mt-5"><RequestList requests={mine} /></div></div>
          )}
        </div>
      </div>
    </>
  );
}
