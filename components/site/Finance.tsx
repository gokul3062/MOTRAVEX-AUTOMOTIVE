"use client";
import { useState } from "react";
import { Slider } from "@/components/ui/slider";
import { rupees, shortRupees } from "@/lib/format";
import { Odometer } from "./Odometer";

/** Equal monthly instalment on a reducing balance: the formula Indian banks use. */
export function monthly(loan: number, yearlyRate: number, months: number) {
  const r = yearlyRate / 1200;
  return Math.round(r === 0 ? loan / months : (loan * r) / (1 - (1 + r) ** -months));
}

export function Finance({ price }: { price: number }) {
  const [down, setDown] = useState(20);
  const [years, setYears] = useState(5);
  const [rate, setRate] = useState(10);
  const loan = Math.round(price * (1 - down / 100));
  const each = monthly(loan, rate, years * 12);
  const scale = (label: string, shown: string, value: number, set: (n: number) => void, min: number, max: number, step: number, say: (n: number) => string) => (
    <div><p className="flex justify-between gap-4 text-[0.9375rem]"><span className="font-semibold">{label}</span><span className="figures text-accent">{shown}</span></p><Slider min={min} max={max} step={step} value={[value]} onValueChange={([n]) => set(n)} labels={[label]} valueText={say} /></div>
  );
  return (
    <div className="grid gap-x-14 gap-y-8 sm:grid-cols-2">
      <div className="grid gap-4">
        {scale("You pay first", shortRupees(price - loan), down, setDown, 0, 80, 5, (n) => `${n}%`)}
        {scale("Over", `${years} ${years === 1 ? "year" : "years"}`, years, setYears, 1, 7, 1, (n) => `${n} years`)}
        {scale("Interest a year", `${rate}%`, rate, setRate, 7, 18, 0.25, (n) => `${n}%`)}
      </div>
      <div className="border-l-2 border-accent pl-6">
        <p className="text-muted">Each month</p>
        <p className="display my-1 text-[2.25rem] lg:text-[2.75rem]"><Odometer value={rupees(each)} /></p>
        <dl className="figures mt-4 grid grid-cols-[1fr_auto] gap-x-6 gap-y-1"><dt className="text-muted">Loan</dt><dd className="text-right">{rupees(loan)}</dd><dt className="text-muted">Interest in all</dt><dd className="text-right">{rupees(each * years * 12 - loan)}</dd></dl>
        <p className="mt-5 text-[0.9375rem] text-muted">A sum to plan with, not a loan offer. Set the rate your own bank quotes; fees, insurance and registration are extra.</p>
      </div>
    </div>
  );
}
