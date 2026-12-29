"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { continueWithGoogle } from "@/app/(site)/account/actions";

type Google = { accounts: { id: {
  initialize: (o: { client_id: string; callback: (r: { credential: string }) => void; ux_mode: "popup"; use_fedcm_for_button: boolean; context: "signin" }) => void;
  renderButton: (el: HTMLElement, o: Record<string, string | number>) => void;
} } };

/**
 * Google's own button, in its dark style. Google asks that its button keeps its look, and people trust it more that way.
 * Shown only when NEXT_PUBLIC_GOOGLE_CLIENT_ID is set.
 */
export function GoogleButton({ clientId, next }: { clientId: string; next: string }) {
  const slot = useRef<HTMLDivElement>(null);
  const [problem, setProblem] = useState("");
  const [busy, start] = useTransition();
  useEffect(() => {
    const draw = () => {
      const google = (window as unknown as { google?: Google }).google;
      if (!google || !slot.current) return;
      google.accounts.id.initialize({
        client_id: clientId, ux_mode: "popup", use_fedcm_for_button: true, context: "signin",
        callback: ({ credential }) => start(async () => { setProblem((await continueWithGoogle(credential, next))?.message ?? ""); }),
      });
      google.accounts.id.renderButton(slot.current, { theme: "filled_black", size: "large", shape: "rectangular", text: "continue_with", logo_alignment: "left", width: Math.min(400, slot.current.offsetWidth) });
    };
    const existing = document.querySelector<HTMLScriptElement>("script[data-google]");
    if (existing) { if ((window as unknown as { google?: Google }).google) draw(); else existing.addEventListener("load", draw); return; }
    const s = Object.assign(document.createElement("script"), { src: "https://accounts.google.com/gsi/client", async: true, onload: draw });
    s.dataset.google = "";
    s.onerror = () => setProblem("Google sign-in couldn't load. Use your mobile number instead.");
    document.head.append(s);
  }, [clientId, next]);
  return (
    <div className="grid gap-3">
      <div ref={slot} className={busy ? "pointer-events-none opacity-60" : undefined} style={{ minHeight: 44 }} />
      {busy && <p role="status" className="text-muted">Signing you in…</p>}
      {problem && <p role="alert" className="border-l-2 border-danger py-1 pl-4 font-medium text-danger">{problem}</p>}
    </div>
  );
}
