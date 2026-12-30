import type { Metadata } from "next";
import { ActionForm, ContactFields, Input, Select, Submit, Textarea } from "@/components/form";
import { Photo } from "@/components/Photo";
import { PageHead } from "@/components/site/PageHead";
import { shortRupees } from "@/lib/format";
import { BUDGETS, FUELS } from "@/lib/options";
import { findMeACar } from "../actions";

export const metadata: Metadata = { title: "Find me a car", description: "Tell us the car you want and what you'd like to spend. If one comes in that fits, we'll contact you.", alternates: { canonical: "/find" } };

export default async function Find({ searchParams }: PageProps<"/find">) {
  const { make } = await searchParams;
  return (
    <>
      <PageHead title="Find me a car" photo="/photos/hero.jpg" back={["/cars", "All cars"]}>Got your heart set on something? Tell us the car and the budget. If one comes in that fits, we&rsquo;ll get in touch.</PageHead>
      <div className="on-dark bg-obsidian py-10 lg:py-16"><div className="wrap grid gap-16 lg:grid-cols-[1.5fr_1fr] lg:gap-24">
        <ActionForm action={findMeACar}>
          <div className="grid gap-5 sm:grid-cols-2">
            <Input name="make" label="Brand" defaultValue={typeof make === "string" ? make.slice(0, 40) : ""} autoComplete="off" /><Input name="model" label="Model" autoComplete="off" optional />
            <Select name="budget" label="Budget" placeholder="Open" options={BUDGETS.map((n) => ({ value: String(n), label: `Up to ${shortRupees(n)}` }))} optional /><Select name="fuel" label="Fuel" placeholder="Any" options={FUELS} optional />
            <Input name="year" label="Not older than" placeholder="2020" inputMode="numeric" maxLength={4} optional />
            <Textarea name="message" label="Anything that matters to you?" hint="A colour, a variant, how soon you need it." optional wide />
          </div>
          <h2 className="heading mt-5 text-2xl">Where to reach you</h2>
          <ContactFields />
          <Submit className="justify-self-start">Start looking</Submit>
        </ActionForm>
        <div className="hidden lg:block"><div className="cut sticky top-28 aspect-[4/5] overflow-hidden [--cut:2.5rem]"><div className="absolute inset-0"><Photo file="/photos/headlight.jpg" alt="" sizes="35vw" /></div></div></div>
      </div></div>
    </>
  );
}
