"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const SOURCE = "mx_source";
const known: [RegExp, string][] = [[/google\./, "Google"], [/instagram\./, "Instagram"], [/facebook\.|fb\./, "Facebook"], [/youtube\.|youtu\.be/, "YouTube"], [/whatsapp\.|wa\.me/, "WhatsApp"], [/bing\./, "Bing"], [/(^|\.)t\.co$|twitter\.|(^|\.)x\.com$/, "X"]];

/** Where this visit came from: a link's utm_source if it has one, otherwise the site before this one. */
function source() {
  const kept = sessionStorage.getItem(SOURCE);
  if (kept) return kept;
  const host = document.referrer ? new URL(document.referrer).hostname : "";
  const found = new URLSearchParams(location.search).get("utm_source") || (host && host !== location.hostname ? (known.find(([r]) => r.test(host))?.[1] ?? host.replace(/^www\./, "")) : "Direct");
  sessionStorage.setItem(SOURCE, found);
  return found;
}

export function CountView() {
  const path = usePathname();
  const last = useRef("");
  useEffect(() => {
    if (last.current === path) return;
    last.current = path;
    try { navigator.sendBeacon("/api/visit", JSON.stringify({ path, source: source() })); } catch { /* Counting is never worth an error. */ }
  }, [path]);
  return null;
}
