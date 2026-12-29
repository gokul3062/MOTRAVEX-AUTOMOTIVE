import assert from "node:assert/strict";
import { test } from "node:test";
import { db, someone } from "./setup.ts";
const S = await import("../lib/sign-in.ts");
const C = await import("../lib/customers.ts");
const E = await import("../lib/enquiries.ts");

const wrong = (code: string) => String((Number(code) + 1) % 1e6).padStart(6, "0");

test("the right code signs in once, and a new number gets a customer record", async () => {
  const { phone } = someone();
  const code = await S.issueCode(phone);
  assert.match(code, /^\d{6}$/);
  const first = await S.redeemCode(phone, code);
  assert.ok("customerId" in first);
  assert.deepEqual(await S.redeemCode(phone, code), { problem: "That code has run out. Ask for a new one." }, "a code works only once");
  const token = await S.openSession(first.customerId);
  assert.equal((await S.sessionCustomer(token))?.phone, phone);
  await S.closeSession(token);
  assert.equal(await S.sessionCustomer(token), undefined);
});

test("five wrong tries use the code up, even if the sixth is right", async () => {
  const { phone } = someone();
  const code = await S.issueCode(phone);
  for (let i = 0; i < 5; i++) assert.ok("problem" in (await S.redeemCode(phone, wrong(code))));
  assert.deepEqual(await S.redeemCode(phone, code), { problem: "Too many wrong tries. Ask for a new code." });
});

test("a new code can't be asked for straight away, and an old one stops working", async () => {
  const { phone } = someone();
  const old = await S.issueCode(phone);
  await assert.rejects(S.issueCode(phone), /wait half a minute/);
  await db.query("UPDATE sign_in_codes SET sent_at = now() - interval '1 minute' WHERE phone=$1", [phone]);
  const fresh = await S.issueCode(phone);
  if (old !== fresh) assert.ok("problem" in (await S.redeemCode(phone, old)));
  assert.ok("customerId" in (await S.redeemCode(phone, fresh)));
});

test("an expired code is refused", async () => {
  const { phone } = someone();
  const code = await S.issueCode(phone);
  await db.query("UPDATE sign_in_codes SET expires_at = now() - interval '1 second' WHERE phone=$1", [phone]);
  assert.ok("problem" in (await S.redeemCode(phone, code)));
});

test("signing in finds the customer's earlier requests, and only theirs", async () => {
  const [me, other] = [someone(), someone()];
  const mine = await E.createEnquiry({ type: "general", contact: { ...me, name: "Priya" }, subject: "Hello" });
  const theirs = await E.createEnquiry({ type: "general", contact: other, subject: "Hello" });
  const result = await S.redeemCode(me.phone, await S.issueCode(me.phone));
  assert.ok("customerId" in result);
  assert.ok(await S.ownsRef(result.customerId, mine));
  assert.ok(!(await S.ownsRef(result.customerId, theirs)));
  assert.equal((await C.customerById(result.customerId))?.name, "Priya", "signing in keeps the name on file");
});

test("someone who signed in before ever booking gets their name from the first request", async () => {
  const me = someone();
  const result = await S.redeemCode(me.phone, await S.issueCode(me.phone));
  assert.ok("customerId" in result);
  assert.equal((await C.customerById(result.customerId))?.name, "");
  await E.createEnquiry({ type: "general", contact: { ...me, name: "Arjun" }, subject: "Hello" });
  await E.createEnquiry({ type: "general", contact: { ...me, name: "Somebody else" }, subject: "Hello" });
  assert.equal((await C.customerById(result.customerId))?.name, "Arjun");
});

test("a reference signs in only with the number it was made with", async () => {
  const [me, other] = [someone(), someone()];
  const mine = await E.createEnquiry({ type: "general", contact: { ...me, name: "Meera" }, subject: "Hello" });
  const theirs = await E.createEnquiry({ type: "general", contact: other, subject: "Hello" });
  const id = await S.customerForReference(me.phone, mine);
  assert.ok(id);
  assert.equal((await C.customerById(id))?.name, "Meera");
  assert.ok((await C.customerById(id))?.last_sign_in, "the sign-in is recorded");
  assert.equal(await S.customerForReference(other.phone, mine), undefined, "someone else's number");
  assert.equal(await S.customerForReference(me.phone, theirs), undefined, "someone else's reference");
  assert.equal(await S.customerForReference(me.phone, "MXB-ZZZZZZ"), undefined, "a reference that doesn't exist");
});

test("only a genuine, fresh Google token for this site is accepted", async () => {
  const { generateKeyPairSync, createSign } = await import("node:crypto");
  const { readGoogleToken } = await import("../lib/google.ts");
  const make = () => { const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 }); return { privateKey, jwk: { ...publicKey.export({ format: "jwk" }), kid: "k1" } }; };
  const [google, forger] = [make(), make()];
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const token = (claims: object, key = google.privateKey) => {
    const body = `${b64({ alg: "RS256", kid: "k1" })}.${b64({ iss: "https://accounts.google.com", aud: "site", sub: "123", email: "a@b.in", email_verified: true, name: "Asha Rao", exp: Date.now() / 1000 + 600, ...claims })}`;
    return `${body}.${createSign("RSA-SHA256").update(body).sign(key, "base64url")}`;
  };
  assert.deepEqual(readGoogleToken(token({}), [google.jwk], "site"), { sub: "123", email: "a@b.in", name: "Asha Rao" });
  assert.equal(readGoogleToken(token({}, forger.privateKey), [google.jwk], "site"), null, "signed by someone else");
  assert.equal(readGoogleToken(token({ aud: "other-site" }), [google.jwk], "site"), null, "made for another site");
  assert.equal(readGoogleToken(token({ exp: Date.now() / 1000 - 1 }), [google.jwk], "site"), null, "expired");
  assert.equal(readGoogleToken(token({ iss: "evil.example" }), [google.jwk], "site"), null, "not from Google");
  assert.equal(readGoogleToken(token({ email_verified: false }), [google.jwk], "site")?.email, "", "an unverified email is not trusted");
  assert.equal(readGoogleToken("nonsense", [google.jwk], "site"), null);
});

test("a Google account links to one customer, and fills an empty email", async () => {
  const [a, b] = [someone(), someone()];
  await E.createEnquiry({ type: "general", contact: { ...a, name: "A" }, subject: "Hi" });
  await E.createEnquiry({ type: "general", contact: { ...b, name: "B" }, subject: "Hi" });
  const [idA, idB] = [(await S.customerForReference(a.phone, (await db.query<{ ref: string }>("SELECT e.ref FROM enquiries e JOIN customers c ON c.id=e.customer_id WHERE c.phone=$1", [a.phone]))[0].ref))!, (await C.listCustomers(b.phone))[0].id];
  const sub = `g-${Date.now()}`;
  assert.equal(await S.customerForGoogle(sub), undefined);
  await S.linkGoogle(idA, { sub, email: "a@gmail.com" });
  assert.equal(await S.customerForGoogle(sub), idA);
  assert.equal((await C.customerById(idA))?.email, "a@gmail.com");
  await S.linkGoogle(idB, { sub, email: "a@gmail.com" });
  assert.equal(await S.customerForGoogle(sub), idB, "linking again moves it");
  assert.equal((await C.customerById(idA))?.google_sub, null);
});

test("sign-in codes go through Fast2SMS's OTP route, and a refusal is reported", async () => {
  const sms = await import("../lib/sms.ts");
  const real = { fetch: globalThis.fetch, key: process.env.FAST2SMS_API_KEY, log: console.error };
  const sent: { url: string; init: RequestInit }[] = [];
  let answer = { return: true, request_id: "x" } as object;
  globalThis.fetch = (async (url: string, init: RequestInit) => { sent.push({ url, init }); return new Response(JSON.stringify(answer)); }) as typeof fetch;
  process.env.FAST2SMS_API_KEY = "test-key";
  console.error = () => {};
  try {
    assert.equal(sms.smsReaches("+919876500001"), true);
    assert.equal(sms.smsReaches("+447700900123"), false, "Fast2SMS sends to Indian numbers only");
    await sms.sendCode("+919876500001", "123456");
    assert.equal(sent[0].url, "https://www.fast2sms.com/dev/bulkV2");
    assert.equal((sent[0].init.headers as Record<string, string>).authorization, "test-key");
    assert.deepEqual(JSON.parse(sent[0].init.body as string), { route: "otp", variables_values: "123456", numbers: "9876500001", flash: "0" });
    answer = { return: false, status_code: 996, message: "Complete website verification" };
    await assert.rejects(sms.sendCode("+919876500001", "123456"), /couldn't send the text message/);
  } finally {
    globalThis.fetch = real.fetch; console.error = real.log;
    if (real.key === undefined) delete process.env.FAST2SMS_API_KEY; else process.env.FAST2SMS_API_KEY = real.key;
  }
});
