import { body, fail, ok } from "@/lib/api";
import { currentStaff } from "@/lib/auth";
import { REASON_AR } from "@/lib/rules";
import { redeem } from "@/lib/subscriptions";

export async function POST(req: Request) {
  const staff = await currentStaff();
  if (!staff) return fail("سجّل دخول الطاقم أول.", 401);
  const b = await body<{ payload?: string }>(req);
  if (typeof b?.payload !== "string" || b.payload.length > 200) return fail(REASON_AR.malformed);
  const r = await redeem({ id: staff.id, cafeId: staff.cafeId }, b.payload);
  if (r.ok) return ok({ result: r });
  return ok({ result: { ...r, message: REASON_AR[r.reason] ?? "تعذر الصرف." } });
}
