"use server";
import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import { currentCustomer, dropGoogle, endSession, heldGoogle, holdGoogle, startSession } from "@/lib/account";
import { verifyGoogleToken } from "@/lib/google";
import { cleanRef, FlowError } from "@/lib/refs";
import { CODE_MINUTES, customerForGoogle, customerForReference, issueCode, linkGoogle, redeemCode, updateOwnDetails, withdrawCode } from "@/lib/sign-in";
import { codesAvailable, sendCode } from "@/lib/sms";
import { FormReader, normalizePhone } from "@/lib/validate";
import { tooMany } from "@/lib/visitor";

/*
 * Signing in has two steps. First the mobile number, then proof that it's theirs: a code texted to it, or, until
 * text messages are set up, any reference we gave them. Google can stand in for both, once it has been linked.
 */

/** The number being proved, and how: "code:+9198…" or "ref:+9198…". */
const PENDING = "mx_signin";
type Pending = { how: "code" | "ref"; phone: string };
async function pending(): Promise<Pending | null> {
  const [how, raw] = (await cookies()).get(PENDING)?.value.split(":") ?? [];
  const phone = normalizePhone(raw ?? "");
  return phone && (how === "code" || how === "ref") ? { how, phone } : null;
}
async function hold(p: Pending) {
  (await cookies()).set(PENDING, `${p.how}:${p.phone}`, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/account", maxAge: CODE_MINUTES * 60 });
}

/** Where to go after signing in: a page on this site, never another site. */
const safeNext = (s: string) => (/^\/(?![/\\])[\w\-/?=&.%]*$/.test(s) ? s : "/account");
const back = (next: string) => `/account${next === "/account" ? "" : `?next=${encodeURIComponent(next)}`}`;

async function send(phone: string): Promise<string | undefined> {
  if (await tooMany("code", 10, 60)) return "That's a lot of codes in a short time. Please try again in an hour.";
  if (await tooMany("code-phone", 5, 60, phone)) return "We've sent several codes to this number. Please wait an hour before asking again.";
  try {
    const code = await issueCode(phone);
    await sendCode(phone, code).catch(async (e) => { await withdrawCode(phone); throw e; });
  } catch (e) {
    if (e instanceof FlowError) return e.message;
    console.error(e);
    return "Something went wrong on our side. Please try again.";
  }
}

/** The number is proved: link Google if it was waiting, start the session, and go on. */
async function signedIn(customerId: number, next: string): Promise<never> {
  const google = await heldGoogle();
  if (google) await linkGoogle(customerId, google);
  await startSession(customerId);
  (await cookies()).delete({ name: PENDING, path: "/account" });
  await dropGoogle();
  redirect(safeNext(next));
}

/** Step one: the number. A code goes out if texts can be sent; otherwise the next screen asks for a reference. */
export async function continueWithPhone(_: FormState, form: FormData): Promise<FormState> {
  const f = new FormReader(form);
  const phone = f.phone();
  if (!f.ok) return { errors: f.errors };
  const byCode = codesAvailable(phone);
  if (byCode) {
    const problem = await send(phone);
    if (problem) return { message: problem };
  }
  await hold({ how: byCode ? "code" : "ref", phone });
  redirect(back(safeNext(f.raw("next"))));
}

export async function checkCode(_: FormState, form: FormData): Promise<FormState> {
  const f = new FormReader(form);
  const p = await pending();
  if (!p) return { message: "This has run out. Enter your number again." };
  const code = f.raw("code").replace(/\D/g, "");
  if (code.length !== 6) return { errors: { code: "Enter the six digits from the text message." } };
  if (await tooMany("verify", 20, 15)) return { message: "Too many tries. Please wait 15 minutes." };
  const result = await redeemCode(p.phone, code);
  if ("problem" in result) return { errors: { code: result.problem } };
  return signedIn(result.customerId, f.raw("next"));
}

export async function checkReference(_: FormState, form: FormData): Promise<FormState> {
  const f = new FormReader(form);
  const p = await pending();
  if (!p) return { message: "This has run out. Enter your number again." };
  const id = cleanRef(f.raw("ref"));
  if (!id) return { errors: { ref: "Enter a reference we gave you, such as MXB-7K2P9Q." } };
  if (await tooMany("ref-sign-in", 10, 15)) return { message: "Too many tries. Please wait 15 minutes." };
  if (await tooMany("ref-sign-in-phone", 10, 60, p.phone)) return { message: "Too many tries for this number. Please wait an hour." };
  const customerId = await customerForReference(p.phone, id.ref);
  // The same answer for a wrong reference and one made with another number, so nobody can learn which exist.
  if (!customerId) return { errors: { ref: "That reference doesn't match this number." } };
  return signedIn(customerId, f.raw("next"));
}

export async function sendAgain(_: FormState, _form: FormData): Promise<FormState> {
  const p = await pending();
  if (!p) redirect("/account");
  const message = await send(p.phone);
  if (message) return { message };
  await hold({ how: "code", phone: p.phone });
  return { saved: "We've sent a new code." };
}

/** On the code screen: prove the number with a reference instead, for someone without signal. */
export async function useReference() {
  const p = await pending();
  if (p) await hold({ how: "ref", phone: p.phone });
  redirect("/account");
}

export async function changeNumber() {
  (await cookies()).delete({ name: PENDING, path: "/account" });
  redirect("/account");
}

/** Called with the token Google gave the browser. A linked account signs straight in; a new one proves its number once. */
export async function continueWithGoogle(token: string, next: string): Promise<{ message: string } | undefined> {
  if (await tooMany("google", 30, 15)) return { message: "Too many tries. Please wait 15 minutes." };
  const google = await verifyGoogleToken(token).catch((e) => { console.error(e); return null; });
  if (!google) return { message: "Google sign-in didn't work. Please try again, or use your mobile number." };
  const customerId = await customerForGoogle(google.sub);
  if (customerId) {
    await startSession(customerId);
    redirect(safeNext(next));
  }
  await holdGoogle(google);
  redirect(back(safeNext(next)));
}

export async function forgetGoogle() {
  await dropGoogle();
  redirect("/account");
}

export async function signOut() {
  await endSession();
  redirect("/account");
}

export async function saveMyDetails(_: FormState, form: FormData): Promise<FormState> {
  const me = await currentCustomer();
  if (!me) redirect("/account");
  const f = new FormReader(form);
  const d = { name: f.text("name", "Enter your name.", 80), email: f.email(), whatsapp: f.checked("whatsapp") };
  if (!f.ok) return { errors: f.errors };
  await updateOwnDetails(me.id, d);
  refresh();
  return { saved: "Saved." };
}
