"use client";
export type BriefCar = { id: number; slug: string; name: string; variant: string; year: number; price: number | null; body: string; fuel: string; cover: string | null };
export type Catalogue = { cars: BriefCar[]; services: { slug: string; name: string; summary: string }[] };

let loading: Promise<Catalogue> | undefined;
/** Fetched once per page load, the first time something needs it. */
export const catalogue = (): Promise<Catalogue> =>
  (loading ??= fetch("/api/cars").then((r) => { if (!r.ok) throw new Error("Could not load the cars"); return r.json(); }).catch((e) => { loading = undefined; throw e; }));
