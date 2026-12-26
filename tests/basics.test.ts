import assert from "node:assert/strict";
import { test } from "node:test";
import { openDays } from "../lib/dates.ts";
import { priceText, readRupees, shortRupees } from "../lib/format.ts";
import { noticeIsGenuine, plainText } from "../lib/mail.ts";
import { hashPassword, passwordMatches } from "../lib/passwords.ts";
import { cleanRef, newRef } from "../lib/refs.ts";
import { FormReader, normalizePhone } from "../lib/validate.ts";

test("phones, references and prices", () => {
  for (const p of ["9876543210", "098765 43210", "+91 98765-43210"]) assert.equal(normalizePhone(p), "+919876543210");
  assert.equal(normalizePhone("+971 50 123 4567"), "+971501234567");
  assert.equal(normalizePhone("12345"), null);
  assert.deepEqual(cleanRef("mxb 2abcde"), { ref: "MXB-2ABCDE", kind: "B" });
  assert.equal(cleanRef("hello"), null);
  assert.equal(cleanRef(newRef("E"))?.kind, "E");
  assert.equal(shortRupees(14500000), "₹1.45 crore");
  assert.equal(shortRupees(6250000), "₹62.5 lakh");
  for (const [typed, n] of [["75 lakh", 7500000], ["1.5 cr", 15000000], ["₹75,00,000", 7500000], ["75", 7500000], ["lots", null]] as const) assert.equal(readRupees(typed), n);
  assert.equal(priceText(null), "Price on request");
});

test("no booking on closed days, today or in the past", () => {
  const days = openDays("2026-01-01");
  assert.ok(days.every((d) => d > "2026-01-01" && new Date(d).getUTCDay() !== 0));
});

test("passwords are salted and checked", async () => {
  const stored = await hashPassword("correct horse battery");
  assert.notEqual(stored, await hashPassword("correct horse battery"));
  assert.ok(await passwordMatches("correct horse battery", stored));
  assert.ok(!(await passwordMatches("wrong", stored)));
});

test("form values are checked, and blanks stay blank", () => {
  const form = new FormData();
  Object.entries({ km: "42,000", year: "1", on: "2026-02-31", ok: "2026-02-28" }).forEach(([k, v]) => form.set(k, v));
  const f = new FormReader(form);
  assert.equal(f.int("km", 0, 1e6, "km"), 42000);
  assert.equal(f.optionalInt("owners", 0, 20, "owners"), null);
  f.int("year", 1900, 2100, "year");
  f.date("on", "on");
  f.date("ok", "ok");
  assert.deepEqual(Object.keys(f.errors), ["year", "on"]);
});

test("a mail notice is trusted only with the right signature, and only for a few minutes", async () => {
  const { createHmac } = await import("node:crypto");
  const key = Buffer.from("a test signing key"), secret = `whsec_${key.toString("base64")}`, now = Date.now(), at = String(Math.floor(now / 1000));
  const headers = (body: string) => new Headers({ "svix-id": "m1", "svix-timestamp": at, "svix-signature": `v1,${createHmac("sha256", key).update(`m1.${at}.${body}`).digest("base64")}` });
  assert.ok(noticeIsGenuine(headers("{}"), "{}", secret, now));
  assert.ok(!noticeIsGenuine(headers("{}"), '{"changed":1}', secret, now));
  assert.ok(!noticeIsGenuine(headers("{}"), "{}", secret, now + 10 * 60_000));
  assert.ok(!noticeIsGenuine(headers("{}"), "{}", undefined, now));
  assert.equal(plainText("<style>x{}</style><p>Hi &amp; bye</p><script>no()</script>Ok"), "Hi & bye\nOk");
});
