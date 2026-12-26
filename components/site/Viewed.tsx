"use client";
import { useEffect } from "react";
import { RECENT } from "@/lib/saved";
import { addTo } from "./useCarList";

/** Notes on this device that the car was opened, for "Recently viewed". */
export function Viewed({ id, price }: { id: number; price: number | null }) {
  useEffect(() => addTo(RECENT, { id, price }), [id, price]);
  return null;
}
