import { FlowError } from "./refs.ts";

/*
 * Sign-in codes go by SMS through MSG91 (msg91.com). See docs/sms.md.
 * Without its settings, the code is printed in the terminal while developing, and on the live site customers sign in with a reference instead.
 */
export const smsReady = () => !!(process.env.MSG91_AUTH_KEY && process.env.MSG91_TEMPLATE_ID);
/** Codes can be used: sent by SMS, or shown in the terminal while developing. */
export const codesAvailable = () => smsReady() || process.env.NODE_ENV !== "production";

/** Sends a sign-in code to a number stored as +91XXXXXXXXXX. */
export async function sendCode(phone: string, code: string) {
  if (!smsReady()) {
    if (process.env.NODE_ENV === "production") throw new FlowError("Codes by text message aren't available yet. Please sign in with a reference instead.");
    console.log(`\n  Sign-in code for ${phone}: ${code}   (SMS isn't set up, so it is shown here instead)\n`);
    return;
  }
  // The template, approved through India's DLT registration, holds the wording and one variable for the code.
  const res = await fetch("https://control.msg91.com/api/v5/flow", {
    method: "POST", signal: AbortSignal.timeout(15_000),
    headers: { authkey: process.env.MSG91_AUTH_KEY!, "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify({ template_id: process.env.MSG91_TEMPLATE_ID, short_url: "0", recipients: [{ mobiles: phone.replace(/^\+/, ""), code }] }),
  });
  if (!res.ok) {
    console.error("SMS refused:", res.status, (await res.text()).slice(0, 300));
    throw new FlowError("We couldn't send the text message. Please try again in a minute.");
  }
}
