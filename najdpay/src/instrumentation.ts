// مهمة دورية داخل الخادم: تذكيرات التجديد كل ٣٠ دقيقة.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  const { sendRenewalReminders } = await import("./lib/reminders");
  const run = () =>
    sendRenewalReminders()
      .then((n) => n && console.log(`reminders: انرسل ${n}`))
      .catch((e) => console.error("reminders failed", e));
  setTimeout(run, 60_000);
  setInterval(run, 30 * 60_000);
}
