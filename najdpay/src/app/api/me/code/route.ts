import { NextResponse } from "next/server";
import { fail } from "@/lib/api";
import { currentCustomer } from "@/lib/auth";
import { makeCode } from "@/lib/code";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const customer = await currentCustomer();
  if (!customer) return fail("سجّل دخولك أول.", 401);
  const id = new URL(req.url).searchParams.get("sub") ?? "";
  const sub = await db.subscription.findUnique({ where: { id } });
  if (!sub || sub.customerId !== customer.id || sub.status !== "active") return fail("الاشتراك غير فعّال.", 404);
  const { payload, expiresAtMs } = makeCode(env.codeSecret(), sub.id, Date.now());
  return NextResponse.json(
    { ok: true, payload, expiresAtMs, cupsLeft: sub.cupsLeft, lastRedeemAt: sub.lastRedeemAt },
    { headers: { "Cache-Control": "no-store" } },
  );
}
