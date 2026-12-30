import type { Metadata } from "next";
import { Photo } from "@/components/Photo";
import { Letters } from "@/components/site/Words";
import { SellForm } from "./SellForm";

export const metadata: Metadata = { title: "Sell your car", description: "Tell us about your car and request a valuation. A member of our team looks at the details and replies.", alternates: { canonical: "/sell" } };

export default async function Sell({ searchParams }: PageProps<"/sell">) {
  const { make, model } = await searchParams;
  const text = (v: unknown) => (typeof v === "string" ? v.slice(0, 60) : "");
  return (
    <div className="on-dark bg-obsidian lg:grid lg:grid-cols-[2fr_3fr]">
      <div className="relative bg-obsidian text-ivory">
        <div className="relative aspect-[16/9] max-h-[60svh] w-full lg:max-h-none lg:sticky lg:top-[4.75rem] lg:aspect-auto lg:h-[calc(100svh-4.75rem)]">
          <div className="absolute inset-0"><Photo file="/photos/headlight.jpg" alt="" sizes="(min-width: 64rem) 40vw, 100vw" eager /></div>
          <div className="absolute inset-0 bg-linear-to-t from-obsidian/90 to-obsidian/10 to-70%" />
          <div className="absolute inset-x-0 bottom-0 p-[clamp(1.25rem,4vw,4rem)]"><h1 className="display text-[clamp(2.125rem,4vw,3.5rem)]"><Letters text="Sell your car" now /></h1><p className="mt-3 max-w-sm text-stone max-lg:hidden">Online calculators guess. We look at your car&rsquo;s details, then get in touch with a valuation.</p></div>
        </div>
      </div>
      <div className="px-[clamp(1.25rem,4vw,4rem)] py-10 lg:py-16"><div className="max-w-[42rem]"><SellForm make={text(make)} model={text(model)} /></div></div>
    </div>
  );
}
