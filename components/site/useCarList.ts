"use client";
import { useSyncExternalStore } from "react";
import { formatList, type Kept, LIMIT, type ListName, parseList } from "@/lib/saved";

const CHANGED = "mx-lists";
const read = (name: string) => document.cookie.split("; ").find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1) ?? "";
const listen = (fn: () => void) => { window.addEventListener(CHANGED, fn); return () => window.removeEventListener(CHANGED, fn); };

function write(name: ListName, list: Kept[]) {
  document.cookie = `${name}=${formatList(list.slice(0, LIMIT[name]))}; path=/; max-age=31536000; samesite=lax`;
  window.dispatchEvent(new Event(CHANGED));
}
/** Puts a car at the front of a list. */
export const addTo = (name: ListName, car: Kept) => write(name, [car, ...parseList(read(name)).filter((k) => k.id !== car.id)]);

export function useCarList(name: ListName) {
  const list = parseList(useSyncExternalStore(listen, () => read(name), () => ""));
  return {
    list, full: list.length >= LIMIT[name],
    has: (id: number) => list.some((k) => k.id === id),
    toggle: (car: Kept) => (list.some((k) => k.id === car.id) ? write(name, list.filter((k) => k.id !== car.id)) : addTo(name, car)),
    clear: () => write(name, []),
  };
}
