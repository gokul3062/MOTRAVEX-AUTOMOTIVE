import { randomInt } from "node:crypto";

/** No 0/O, 1/I/L, so a reference survives being read out over the phone. */
const alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
/** MXE-… for an enquiry, MXB-… for a booking. About 890 million of each. */
export const newRef = (kind: "E" | "B") =>
  `MX${kind}-${Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("")}`;

/** Tidies a typed reference; null if it can't be one. */
export function cleanRef(input: string) {
  const m = input.toUpperCase().replace(/[^A-Z0-9]/g, "").match(/^MX([EB])([A-Z0-9]{6})$/);
  return m && { ref: `MX${m[1]}-${m[2]}`, kind: m[1] as "E" | "B" };
}
/** A rule was broken in a way the person can put right; the message is shown to them. */
export class FlowError extends Error {}
