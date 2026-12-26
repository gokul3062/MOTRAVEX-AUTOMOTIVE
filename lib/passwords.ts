import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((done, fail) => scrypt(password.normalize("NFKC"), salt, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, key) => (e ? fail(e) : done(key))));

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("base64url")}.${(await derive(password, salt)).toString("base64url")}`;
}
export async function passwordMatches(password: string, stored: string) {
  const [salt, key] = stored.split(".").map((p) => Buffer.from(p, "base64url"));
  return timingSafeEqual(await derive(password, salt), key);
}
