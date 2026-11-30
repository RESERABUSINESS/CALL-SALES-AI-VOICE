// طلب JSON بسيط يرجّع { ok, error, ... } دايمًا، حتى لو انقطع الاتصال.
export async function call<T = Record<string, unknown>>(url: string, method: string, data?: unknown): Promise<{ ok: boolean; error?: string } & T> {
  try {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    return await res.json();
  } catch {
    return { ok: false, error: "تعذر الاتصال. تأكد من الإنترنت وجرّب مرة ثانية." } as { ok: boolean; error?: string } & T;
  }
}
