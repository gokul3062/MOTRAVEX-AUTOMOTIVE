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
