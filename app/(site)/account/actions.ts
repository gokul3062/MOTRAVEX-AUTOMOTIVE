"use server";
import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import { currentCustomer, endSession, startSession } from "@/lib/account";
import { cleanRef, FlowError } from "@/lib/refs";
import { CODE_MINUTES, customerForReference, issueCode, redeemCode, updateOwnDetails, withdrawCode } from "@/lib/sign-in";
import { sendCode } from "@/lib/sms";
import { FormReader, normalizePhone } from "@/lib/validate";
import { tooMany } from "@/lib/visitor";

/** The number a code was just sent to, so the next screen asks only for the code. */
const PENDING = "mx_signin";
const pendingPhone = async () => normalizePhone((await cookies()).get(PENDING)?.value ?? "");
/** Where to go after signing in: a page on this site, never another site. */
const safeNext = (s: string) => (/^\/(?![/\\])[\w\-/?=&.%]*$/.test(s) ? s : "/account");
const nextQuery = (next: string) => (next === "/account" ? "" : `?next=${encodeURIComponent(next)}`);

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
  (await cookies()).set(PENDING, phone, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/account", maxAge: CODE_MINUTES * 60 });
}

export async function askForCode(_: FormState, form: FormData): Promise<FormState> {
  const f = new FormReader(form);
  const phone = f.phone();
  if (!f.ok) return { errors: f.errors };
  const problem = await send(phone);
  if (problem) return { message: problem };
  redirect(`/account${nextQuery(safeNext(f.raw("next")))}`);
}

export async function sendAgain(_: FormState, _form: FormData): Promise<FormState> {
  const phone = await pendingPhone();
  if (!phone) redirect("/account");
  const message = await send(phone);
  return message ? { message } : { saved: "We've sent a new code." };
}

export async function checkCode(_: FormState, form: FormData): Promise<FormState> {
  const f = new FormReader(form);
  const phone = await pendingPhone();
  if (!phone) return { message: "Your code has run out. Enter your number again." };
  const code = f.raw("code").replace(/\D/g, "");
  if (code.length !== 6) return { errors: { code: "Enter the six digits from the text message." } };
  if (await tooMany("verify", 20, 15)) return { message: "Too many tries. Please wait 15 minutes." };
  const result = await redeemCode(phone, code);
  if ("problem" in result) return { errors: { code: result.problem } };
  await startSession(result.customerId);
  (await cookies()).delete({ name: PENDING, path: "/account" });
  redirect(safeNext(f.raw("next")));
}

export async function signInWithReference(_: FormState, form: FormData): Promise<FormState> {
  const f = new FormReader(form);
  const phone = f.phone();
  const id = cleanRef(f.raw("ref"));
  if (!id) f.errors.ref = "Enter a reference we gave you, such as MXB-7K2P9Q.";
  if (!f.ok || !id) return { errors: f.errors };
  if (await tooMany("ref-sign-in", 10, 15)) return { message: "Too many tries. Please wait 15 minutes." };
  if (await tooMany("ref-sign-in-phone", 10, 60, phone)) return { message: "Too many tries for this number. Please wait an hour." };
  const customerId = await customerForReference(phone, id.ref);
  // The same answer for a wrong reference and a wrong number, so nobody can learn which exist.
  if (!customerId) return { message: "We can't find a request with that reference and number." };
  await startSession(customerId);
  redirect(safeNext(f.raw("next")));
}

export async function changeNumber() {
  (await cookies()).delete({ name: PENDING, path: "/account" });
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
