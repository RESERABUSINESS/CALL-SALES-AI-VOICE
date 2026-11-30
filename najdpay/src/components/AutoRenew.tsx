"use client";
import { useState } from "react";
import { call } from "./post";

export default function AutoRenew({ subscriptionId, initial }: { subscriptionId: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  return (
    <label className="row small" style={{ gap: 8 }}>
      <input
        type="checkbox"
        checked={on}
        disabled={busy}
        onChange={async (e) => {
          const v = e.target.checked;
          setBusy(true);
          const r = await call(`/api/me/subscription/${subscriptionId}`, "PATCH", { autoRenew: v });
          setBusy(false);
          if (r.ok) setOn(v);
        }}
        style={{ accentColor: "var(--accent)", width: 20, height: 20 }}
      />
      {on ? "مفعّل" : "متوقف"}
    </label>
  );
}
