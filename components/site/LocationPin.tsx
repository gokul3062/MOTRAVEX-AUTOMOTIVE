"use client";
import { useRef, useState } from "react";

type Pin = { lat: number; lng: number; within: number };
type State = { at: "idle" } | { at: "finding" } | { at: "pinned"; pin: Pin; suggested: boolean } | { at: "failed"; why: string };

/** Turns OpenStreetMap's answer into an Indian-style address line: house and street, area, city. */
function addressLine(a: Record<string, string>) {
  const street = [a.house_number, a.road].filter(Boolean).join(", ");
  return [street, a.neighbourhood || a.suburb || a.quarter, a.city || a.town || a.village || a.county].filter(Boolean).join(", ");
}

/**
 * Shares the phone's location with a home-visit booking, so the technician gets the exact spot.
 * Free: the browser finds the place, and OpenStreetMap suggests the address for any field still empty.
 */
export function LocationPin() {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State>({ at: "idle" });

  const fill = async ({ lat, lng }: Pin) => {
    const form = box.current?.closest("form");
    const [address, pincode] = [form?.querySelector<HTMLTextAreaElement>("[name=address]"), form?.querySelector<HTMLInputElement>("[name=pincode]")];
    if (address?.value.trim() && pincode?.value.trim()) return false;
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=en&lat=${lat}&lon=${lng}`, { signal: AbortSignal.timeout(8000) });
      const a: Record<string, string> = (await res.json()).address ?? {};
      let used = false;
      if (address && !address.value.trim() && addressLine(a)) { address.value = addressLine(a); used = true; }
      const pin = a.postcode?.replace(/\s/g, "");
      if (pincode && !pincode.value.trim() && pin && /^[1-9]\d{5}$/.test(pin)) { pincode.value = pin; used = true; }
      return used;
    } catch { return false; /* The pin is still saved; the address is typed by hand. */ }
  };

  const find = () => {
    if (!navigator.geolocation) return setState({ at: "failed", why: "This browser can't share a location. Type the address instead." });
    setState({ at: "finding" });
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const pin = { lat: Math.round(coords.latitude * 1e5) / 1e5, lng: Math.round(coords.longitude * 1e5) / 1e5, within: Math.round(coords.accuracy) };
        setState({ at: "pinned", pin, suggested: false });
        const suggested = await fill(pin);
        setState({ at: "pinned", pin, suggested });
      },
      (e) => setState({ at: "failed", why: e.code === e.PERMISSION_DENIED ? "Location is switched off for this site. Type the address instead, or allow location in your browser settings." : "We couldn't find your location. Type the address instead." }),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    );
  };

  const pin = state.at === "pinned" ? state.pin : undefined;
  return (
    <div ref={box} className="sm:col-span-full">
      <input type="hidden" name="lat" value={pin?.lat ?? ""} /><input type="hidden" name="lng" value={pin?.lng ?? ""} />
      {pin ? (
        <div className="cut flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border border-accent px-5 py-4 [--cut:0.9rem]">
          <p className="flex items-center gap-3 font-semibold">
            <svg viewBox="0 0 20 20" className="size-5 shrink-0 text-accent" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><path d="M10 18.5s6-5.600 6-10.500a6 6 0 1 0-12 0c0 4.900 6 10.500 6 10.500Z" /><circle cx="10" cy="8" r="2.200" /></svg>
            <span>Location pinned{pin.within < 1000 && <span className="font-normal text-muted">, accurate to about {pin.within < 20 ? 20 : Math.round(pin.within / 10) * 10} m</span>}</span>
          </p>
          <span className="flex gap-6">
            <a className="link" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${pin.lat},${pin.lng}`}>Check on the map</a>
            <button type="button" className="link" onClick={() => setState({ at: "idle" })}>Remove</button>
          </span>
          {state.at === "pinned" && state.suggested && <p className="w-full text-[0.9375rem] text-muted">We&rsquo;ve suggested the address below from OpenStreetMap. Please check it and add your flat or house number.</p>}
        </div>
      ) : (
        <>
          <button type="button" onClick={find} disabled={state.at === "finding"} className="button line small gap-3">
            <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><circle cx="10" cy="10" r="5.500" /><circle cx="10" cy="10" r="1.600" fill="currentColor" /><path d="M10 1v3.500M10 15.500V19M1 10h3.500M15.500 10H19" /></svg>
            {state.at === "finding" ? "Finding you…" : "Use my current location"}
          </button>
          <p role={state.at === "failed" ? "alert" : undefined} className="mt-2 text-[0.9375rem] text-muted">
            {state.at === "failed" ? state.why : "Standing by the car? Share the exact spot so our technician finds it first time."}
          </p>
        </>
      )}
    </div>
  );
}
