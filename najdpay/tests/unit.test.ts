import { describe, expect, it } from "vitest";
import { checkCode, makeCode, WINDOW_SECONDS } from "../src/lib/code";
import { decideRedeem, COOLDOWN_MS } from "../src/lib/rules";
import { decodeSession, encodeSession } from "../src/lib/session";
import { normalizePhone, savingPercent } from "../src/lib/format";
import { hashPin, verifyPin } from "../src/lib/crypto";

const SECRET = "test-secret-test-secret-test-secret";
const SUB = "clsub0000000000000000001";
const T = 1_800_000_000_000;

describe("rotating code", () => {
  it("accepts a fresh code", () => {
    const { payload } = makeCode(SECRET, SUB, T);
    expect(checkCode(SECRET, payload, T)).toEqual({ ok: true, subscriptionId: SUB });
  });
  it("accepts the previous window (grace) but not older", () => {
    const { payload } = makeCode(SECRET, SUB, T);
    expect(checkCode(SECRET, payload, T + WINDOW_SECONDS * 1000).ok).toBe(true);
    expect(checkCode(SECRET, payload, T + WINDOW_SECONDS * 2000 + 1000)).toEqual({ ok: false, reason: "expired" });
  });
  it("rejects a code from the future", () => {
    const { payload } = makeCode(SECRET, SUB, T + 5 * WINDOW_SECONDS * 1000);
    expect(checkCode(SECRET, payload, T)).toEqual({ ok: false, reason: "expired" });
  });
  it("rejects a forged or tampered code", () => {
    const { payload } = makeCode("other-secret-other-secret-other-sec", SUB, T);
    expect(checkCode(SECRET, payload, T)).toEqual({ ok: false, reason: "bad_signature" });
    const good = makeCode(SECRET, SUB, T).payload.split(".");
    good[1] = "clsub0000000000000000002";
    expect(checkCode(SECRET, good.join("."), T)).toEqual({ ok: false, reason: "bad_signature" });
  });
  it("rejects junk", () => {
    expect(checkCode(SECRET, "hello", T)).toEqual({ ok: false, reason: "malformed" });
    expect(checkCode(SECRET, "NP1.x.y.z", T)).toEqual({ ok: false, reason: "malformed" });
  });
});

describe("redeem rules", () => {
  const now = new Date(T);
  const base = { cafeId: "cafe1", status: "active", cupsLeft: 5, endsAt: new Date(T + 864e5), lastRedeemAt: null };
  it("allows a valid redeem", () => {
    expect(decideRedeem({ staffCafeId: "cafe1", sub: base, now })).toEqual({ ok: true });
  });
  it("blocks other cafes, inactive, expired and empty", () => {
    expect(decideRedeem({ staffCafeId: "cafe2", sub: base, now })).toMatchObject({ reason: "wrong_cafe" });
    expect(decideRedeem({ staffCafeId: "cafe1", sub: { ...base, status: "pending" }, now })).toMatchObject({ reason: "inactive" });
    expect(decideRedeem({ staffCafeId: "cafe1", sub: { ...base, endsAt: new Date(T - 1) }, now })).toMatchObject({ reason: "expired" });
    expect(decideRedeem({ staffCafeId: "cafe1", sub: { ...base, cupsLeft: 0 }, now })).toMatchObject({ reason: "empty" });
  });
  it("enforces the cooldown and reports the wait", () => {
    const sub = { ...base, lastRedeemAt: new Date(T - 60_000) };
    expect(decideRedeem({ staffCafeId: "cafe1", sub, now })).toEqual({ ok: false, reason: "cooldown", waitSeconds: COOLDOWN_MS / 1000 - 60 });
    const later = { ...base, lastRedeemAt: new Date(T - COOLDOWN_MS) };
    expect(decideRedeem({ staffCafeId: "cafe1", sub: later, now })).toEqual({ ok: true });
  });
});

describe("sessions", () => {
  it("round-trips and rejects tampering and expiry", () => {
    const tok = encodeSession(SECRET, "cust1", T + 1000);
    expect(decodeSession(SECRET, tok, T)).toBe("cust1");
    expect(decodeSession(SECRET, tok, T + 2000)).toBeNull();
    expect(decodeSession("x".repeat(40), tok, T)).toBeNull();
    const [body, sig] = tok.split(".");
    const forged = Buffer.from(JSON.stringify({ id: "admin", exp: T + 1000 })).toString("base64url");
    expect(decodeSession(SECRET, `${forged}.${sig}`, T)).toBeNull();
    expect(decodeSession(SECRET, `${body}.`, T)).toBeNull();
  });
});

describe("helpers", () => {
  it("normalizes Saudi mobile numbers", () => {
    expect(normalizePhone("0551234567")).toBe("0551234567");
    expect(normalizePhone("+966 55 123 4567")).toBe("0551234567");
    expect(normalizePhone("00966551234567")).toBe("0551234567");
    expect(normalizePhone("٠٥٥١٢٣٤٥٦٧")).toBe("0551234567");
    expect(normalizePhone("551234567")).toBe("0551234567");
    expect(normalizePhone("0112345678")).toBeNull();
    expect(normalizePhone("12345")).toBeNull();
  });
  it("computes the saving percent", () => {
    expect(savingPercent(26000, 20, 1700)).toBe(24);
    expect(savingPercent(40000, 20, 1700)).toBe(0);
  });
  it("hashes and verifies PINs", () => {
    const h = hashPin("1234");
    expect(verifyPin("1234", h)).toBe(true);
    expect(verifyPin("1235", h)).toBe(false);
  });
});

import { decideEmployeeRedeem } from "../src/lib/rules";
import { riyadhDayStart, riyadhPeriod } from "../src/lib/time";

describe("company coffee rules", () => {
  const now = new Date(T);
  const company = { cafeId: "cafe1", status: "active", dailyLimit: 2 };
  const employee = { active: true, lastRedeemAt: null };
  it("allows within the daily limit", () => {
    expect(decideEmployeeRedeem({ staffCafeId: "cafe1", employee, company, usedToday: 1, now })).toEqual({ ok: true });
  });
  it("blocks over the limit, paused company, stopped employee and another cafe", () => {
    expect(decideEmployeeRedeem({ staffCafeId: "cafe1", employee, company, usedToday: 2, now })).toMatchObject({ reason: "daily_limit" });
    expect(decideEmployeeRedeem({ staffCafeId: "cafe1", employee, company: { ...company, status: "paused" }, usedToday: 0, now })).toMatchObject({ reason: "company_paused" });
    expect(decideEmployeeRedeem({ staffCafeId: "cafe1", employee: { ...employee, active: false }, company, usedToday: 0, now })).toMatchObject({ reason: "employee_off" });
    expect(decideEmployeeRedeem({ staffCafeId: "cafe2", employee, company, usedToday: 0, now })).toMatchObject({ reason: "wrong_cafe" });
  });
  it("keeps the gap between cups", () => {
    const r = decideEmployeeRedeem({ staffCafeId: "cafe1", employee: { active: true, lastRedeemAt: new Date(T - 60_000) }, company, usedToday: 1, now });
    expect(r).toMatchObject({ reason: "cooldown" });
  });
});

describe("Riyadh time", () => {
  it("starts the day at midnight Riyadh time", () => {
    // 2026-12-01 01:30 Riyadh = 2026-11-30 22:30 UTC
    const d = riyadhDayStart(new Date("2026-11-30T22:30:00Z"));
    expect(d.toISOString()).toBe("2026-11-30T21:00:00.000Z");
    expect(riyadhPeriod(new Date("2026-11-30T22:30:00Z"))).toBe("2026-12");
  });
});
