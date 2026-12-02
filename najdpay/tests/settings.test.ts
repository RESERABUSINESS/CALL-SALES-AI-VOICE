// إعدادات اللوحة: اللي يحفظه المشرف يغلب، والفاضي يرجع لمتغيرات البيئة، والقيم الغلط تنرفض.
import { describe, expect, it, vi } from "vitest";
import { resolveSettings, validateSettings } from "../src/lib/settings";

const row = { demoMode: null, otpMethod: null, remindersOn: true, remindDays: 2, remindCups: 2 };

describe("settings", () => {
  it("falls back to env when the panel has no value", () => {
    const s = resolveSettings(null);
    expect(s.demoFrom).toBe("env");
    expect(s.otpMethod).toBe("sms");
    expect(s.remindersOn).toBe(true);
  });

  it("panel values win, and demo controls the code echo", () => {
    const on = resolveSettings({ ...row, demoMode: true, otpMethod: "whatsapp" });
    expect(on).toMatchObject({ demoMode: true, otpEcho: true, mockPayAllowed: true, otpMethod: "whatsapp", demoFrom: "panel" });
    vi.stubEnv("OTP_DEV_ECHO", "");
    const off = resolveSettings({ ...row, demoMode: false });
    vi.unstubAllEnvs();
    expect(off.demoMode).toBe(false);
    expect(off.otpEcho).toBe(false);
  });

  it("rejects bad input", () => {
    expect(typeof validateSettings({ otpMethod: "email" })).toBe("string");
    expect(typeof validateSettings({ remindDays: 0 })).toBe("string");
    expect(typeof validateSettings({ remindCups: 9 })).toBe("string");
    expect(typeof validateSettings({ demoMode: "yes" })).toBe("string");
    expect(typeof validateSettings(null)).toBe("string");
    expect(validateSettings({ demoMode: false, otpMethod: "whatsapp", remindersOn: true, remindDays: 3, remindCups: 1, extra: 1 }))
      .toEqual({ demoMode: false, otpMethod: "whatsapp", remindersOn: true, remindDays: 3, remindCups: 1 });
  });
});
