import { createPublicKey, createVerify, type JsonWebKeyInput } from "node:crypto";

/*
 * "Sign in with Google". The browser gets a signed ID token from Google; this checks it here, with Google's
 * published keys, so nobody can pretend to be someone else. Needs NEXT_PUBLIC_GOOGLE_CLIENT_ID (see docs/google.md).
 */
export const googleClientId = () => process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";

export type GoogleIdentity = { sub: string; email: string; name: string };
type Jwk = JsonWebKeyInput["key"] & { kid?: string };

/** Reads a token signed by one of `keys` for this site. Null if anything about it is wrong. */
export function readGoogleToken(token: string, keys: Jwk[], clientId: string, now = Date.now()): GoogleIdentity | null {
  try {
    const [head, body, signature] = token.split(".");
    if (!signature || !clientId) return null;
    const header = JSON.parse(Buffer.from(head, "base64url").toString());
    const claims = JSON.parse(Buffer.from(body, "base64url").toString());
    const key = keys.find((k) => k.kid === header.kid);
    if (!key || header.alg !== "RS256") return null;
    const genuine = createVerify("RSA-SHA256").update(`${head}.${body}`).verify(createPublicKey({ key, format: "jwk" }), Buffer.from(signature, "base64url"));
    const fresh = typeof claims.exp === "number" && claims.exp * 1000 > now;
    if (!genuine || !fresh || claims.aud !== clientId || !["accounts.google.com", "https://accounts.google.com"].includes(claims.iss) || typeof claims.sub !== "string") return null;
    return { sub: claims.sub, email: claims.email_verified === true && typeof claims.email === "string" ? claims.email : "", name: typeof claims.name === "string" ? claims.name.slice(0, 80) : "" };
  } catch { return null; }
}

let cached: { at: number; keys: Jwk[] } | undefined;
/** Google changes its keys every few days, so they are fetched and kept for an hour. */
async function googleKeys(): Promise<Jwk[]> {
  if (!cached || Date.now() - cached.at > 3600_000) {
    const res = await fetch("https://www.googleapis.com/oauth2/v3/certs", { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`Google keys: ${res.status}`);
    cached = { at: Date.now(), keys: (await res.json()).keys };
  }
  return cached.keys;
}

export const verifyGoogleToken = async (token: string) => readGoogleToken(token, await googleKeys(), googleClientId());
