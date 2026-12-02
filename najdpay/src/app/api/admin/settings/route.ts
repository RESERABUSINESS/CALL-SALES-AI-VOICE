import { body, fail, ok } from "@/lib/api";
import { isAdmin } from "@/lib/admin";
import { saveSettings, validateSettings } from "@/lib/settings";

export async function PATCH(req: Request) {
  if (!isAdmin()) return fail("سجّل دخول المشرف أول.", 401);
  const input = validateSettings(await body(req));
  if (typeof input === "string") return fail(input);
  const s = await saveSettings(input);
  return ok({ settings: s });
}
