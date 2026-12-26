"use client";
import { useState } from "react";
import { ActionForm, ContactFields, Input, Problem, Textarea } from "@/components/form";
import { PhotoUpload } from "@/components/PhotoUpload";
import { Steps } from "@/components/site/Steps";
import { photoUrl } from "@/lib/media-url";
import { CONDITIONS } from "@/lib/options";
import type { Receipt } from "@/lib/uploads";
import { sellCar, signSellPhoto } from "../actions";

export function SellForm({ make, model }: { make: string; model: string }) {
  const [photos, setPhotos] = useState<Receipt[]>([]);
  return (
    <ActionForm action={sellCar}>
      <Steps submit="Request a valuation" steps={[
        { title: "Brand and model", content: <div className="grid gap-5 sm:grid-cols-2"><Input name="make" label="Brand" defaultValue={make} autoComplete="off" /><Input name="model" label="Model" defaultValue={model} autoComplete="off" /></div> },
        { title: "Year and kilometres", content: <div className="grid gap-5 sm:grid-cols-2"><Input name="year" label="Year" inputMode="numeric" maxLength={4} /><Input name="km" label="Kilometres driven" inputMode="numeric" /></div> },
        { title: "Condition", content: (
          <div className="grid gap-6">
            <fieldset className="field"><legend className="label">Overall condition</legend>
              <div className="grid gap-2 sm:grid-cols-2">{CONDITIONS.map((c) => <label key={c} className="choice"><input type="radio" name="condition" value={c} required /><span>{c}</span></label>)}</div><Problem name="condition" />
            </fieldset>
            <div className="field"><p className="label">Photos <span className="font-normal opacity-70">(optional)</span></p>
              <PhotoUpload sign={signSellPhoto} limit={12 - photos.length} label={photos.length ? "Add more photos" : "Add photos"} onDone={(r) => setPhotos((p) => [...p, ...r].slice(0, 12))} />
              {photos.length > 0 && <ul className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">{photos.map((p, i) => (
                <li key={p.public_id} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photoUrl(p.public_id, 480)} alt={`Your photo ${i + 1}`} className="aspect-square w-full object-cover" />
                  <button type="button" onClick={() => setPhotos((all) => all.filter((x) => x !== p))} className="absolute right-0 top-0 grid size-8 place-items-center bg-obsidian text-ivory" aria-label={`Remove photo ${i + 1}`}>×</button>
                </li>))}</ul>}
              <input type="hidden" name="photos" value={JSON.stringify(photos)} />
            </div>
            <Textarea name="message" label="Anything we should know?" hint="Service history, repairs, number of owners, city of registration." optional />
          </div>) },
        { title: "Your details", content: <ContactFields /> },
      ]} />
    </ActionForm>
  );
}
