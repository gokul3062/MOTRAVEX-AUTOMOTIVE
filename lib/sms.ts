import { FlowError } from "./refs.ts";

/*
 * Sign-in codes go by SMS. See docs/sms.md. Two providers are supported; Fast2SMS is used when both are set.
 * - Fast2SMS (fast2sms.com), OTP route: sends our code in Fast2SMS's own approved wording, so no DLT registration of
 *   our own is needed. Indian numbers only.
 * - MSG91 (msg91.com): our own DLT-approved template, with the code as its variable.
 * Without either, the code is printed in the terminal while developing, and on the live site customers sign in with a reference instead.
 */
const fast2sms = () => process.env.FAST2SMS_API_KEY;
const msg91 = () => process.env.MSG91_AUTH_KEY && process.env.MSG91_TEMPLATE_ID;
export const smsReady = () => !!(fast2sms() || msg91());
/** Whether a text message can reach this number. */
export const smsReaches = (phone: string) => !!msg91() || (!!fast2sms() && phone.startsWith("+91"));
/** Whether a code can reach this number: by SMS, or in the terminal while developing. Without a number: any number. */
export const codesAvailable = (phone?: string) =>
  process.env.NODE_ENV !== "production" || !!msg91() || (!!fast2sms() && (!phone || phone.startsWith("+91")));

const refused = async (res: Response, who: string, text?: string) => {
  console.error(`SMS refused by ${who}:`, res.status, (text ?? (await res.text())).slice(0, 300));
  throw new FlowError("We couldn't send the text message. Please try again in a minute.");
};

/** Sends a sign-in code to a number stored as +91XXXXXXXXXX, or +<country><number>. */
export async function sendCode(phone: string, code: string) {
  if (fast2sms() && phone.startsWith("+91")) {
    const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
      method: "POST", signal: AbortSignal.timeout(15_000),
      headers: { authorization: fast2sms()!, "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify({ route: "otp", variables_values: code, numbers: phone.slice(3), flash: "0" }),
    });
    // Fast2SMS can answer 200 with { return: false }, for example when a setup step in its dashboard is missing.
    const text = await res.text();
    const said = (() => { try { return JSON.parse(text) as { return?: boolean }; } catch { return null; } })();
    if (!res.ok || said?.return !== true) return refused(res, "Fast2SMS", text);
    return;
  }
  if (msg91()) {
    // The template, approved through India's DLT registration, holds the wording and one variable for the code.
    const res = await fetch("https://control.msg91.com/api/v5/flow", {
      method: "POST", signal: AbortSignal.timeout(15_000),
      headers: { authkey: process.env.MSG91_AUTH_KEY!, "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify({ template_id: process.env.MSG91_TEMPLATE_ID, short_url: "0", recipients: [{ mobiles: phone.replace(/^\+/, ""), code }] }),
    });
    if (!res.ok) return refused(res, "MSG91");
    return;
  }
  if (process.env.NODE_ENV === "production") throw new FlowError("Codes by text message aren't available for this number. Please sign in with a reference instead.");
  console.log(`\n  Sign-in code for ${phone}: ${code}   (SMS isn't set up${smsReady() ? " for this number" : ""}, so it is shown here instead)\n`);
}
