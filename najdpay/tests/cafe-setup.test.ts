// ربط البوابة بنفسه، وروابط الموقع.
import { afterEach, describe, expect, it, vi } from "vitest";
import { GATEWAYS } from "../src/lib/gateways";
import { cleanCoord, cleanMapsUrl, mapLink } from "../src/lib/location";
import { weakPin } from "../src/lib/crypto";

const respond = (status: number, body = "{}") => vi.fn(async () => new Response(body, { status }));
afterEach(() => vi.unstubAllGlobals());

describe("gateway key check", () => {
  it("accepts a key the gateway accepts, rejects 401/403, and surfaces outages", async () => {
    for (const id of ["streampay", "moyasar"] as const) {
      vi.stubGlobal("fetch", respond(200, '{"data":[]}'));
      expect(await GATEWAYS[id].verify("k")).toBe(true);
      vi.stubGlobal("fetch", respond(401));
      expect(await GATEWAYS[id].verify("k")).toBe(false);
      vi.stubGlobal("fetch", respond(403));
      expect(await GATEWAYS[id].verify("k")).toBe(false);
      vi.stubGlobal("fetch", respond(503));
      await expect(GATEWAYS[id].verify("k")).rejects.toThrow();
    }
  });

  it("sends the key the way each gateway expects", async () => {
    const f = respond(200);
    vi.stubGlobal("fetch", f);
    await GATEWAYS.streampay.verify("sp_key_1234567890abcdefghij");
    expect((f.mock.calls[0] as unknown as [URL, RequestInit])[1].headers).toMatchObject({ "x-api-key": "sp_key_1234567890abcdefghij" });
    await GATEWAYS.moyasar.verify("sk_live_abc");
    const h = (f.mock.calls[1] as unknown as [string, RequestInit])[1].headers as Record<string, string>;
    expect(h.Authorization).toBe("Basic " + Buffer.from("sk_live_abc:").toString("base64"));
  });

  it("checks the key shape before calling anyone", () => {
    expect(GATEWAYS.moyasar.keyRe.test("sk_live_" + "a".repeat(24))).toBe(true);
    expect(GATEWAYS.moyasar.keyRe.test("pk_live_" + "a".repeat(24))).toBe(false);
    expect(GATEWAYS.streampay.keyRe.test("short")).toBe(false);
    expect(GATEWAYS.streampay.keyRe.test("has space " + "a".repeat(20))).toBe(false);
  });
});

describe("cafe location", () => {
  it("accepts google maps links only", () => {
    expect(cleanMapsUrl("https://maps.app.goo.gl/AbCd123")).toBe("https://maps.app.goo.gl/AbCd123");
    expect(cleanMapsUrl("https://www.google.com/maps/place/x/@24.7,46.6,17z")).toContain("google.com/maps");
    expect(cleanMapsUrl("https://evil.example/maps")).toBe("bad");
    expect(cleanMapsUrl("http://maps.google.com/?q=1,2")).toBe("bad");
    expect(cleanMapsUrl("https://www.google.com/search?q=x")).toBe("bad");
    expect(cleanMapsUrl("javascript:alert(1)")).toBe("bad");
    expect(cleanMapsUrl("")).toBeNull();
  });
  it("validates coordinates and builds a map link", () => {
    expect(cleanCoord(24.7136, 46.6753)).toEqual({ lat: 24.7136, lng: 46.6753 });
    expect(cleanCoord(200, 1)).toBe("bad");
    expect(mapLink({ mapsUrl: null, lat: 24.7, lng: 46.6 })).toBe("https://www.google.com/maps?q=24.7,46.6");
    expect(mapLink({ mapsUrl: null, lat: null, lng: null })).toBeNull();
  });
  it("rejects easy PINs", () => {
    expect(weakPin("1111")).toBe(true);
    expect(weakPin("1234")).toBe(true);
    expect(weakPin("4821")).toBe(false);
  });
});
