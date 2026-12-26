"use client";
import Link from "next/link";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="bg-obsidian text-ivory"><div className="wrap flex min-h-[70svh] flex-col items-start justify-center py-24">
      <h1 className="display text-[clamp(2rem,4vw,3.5rem)]">This page didn&rsquo;t load</h1><p className="mt-4 text-lg text-stone">The fault is on our side. Trying again usually works.</p>
      <div className="mt-8 flex flex-wrap gap-3"><button type="button" className="button" onClick={reset}>Try again</button><Link href="/" className="button line">Home</Link></div>
    </div></div>
  );
}
