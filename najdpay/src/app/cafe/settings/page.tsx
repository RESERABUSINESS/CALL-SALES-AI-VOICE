import { redirect } from "next/navigation";
import { currentStaff } from "@/lib/auth";
import { GATEWAYS } from "@/lib/gateways";
import StaffShell from "@/components/StaffShell";
import { LocationForm, PaymentConnect } from "@/components/CafeSettings";

export const dynamic = "force-dynamic";

export default async function CafeSettingsPage() {
  const staff = await currentStaff();
  if (!staff) redirect("/cafe/login");
  if (staff.role !== "owner") redirect("/cafe");
  const c = staff.cafe;
  const gateways = (Object.keys(GATEWAYS) as (keyof typeof GATEWAYS)[]).map((id) => ({ id, name: GATEWAYS[id].name, keyLabel: GATEWAYS[id].keyLabel, keyHint: GATEWAYS[id].keyHint, where: GATEWAYS[id].where }));
  return (
    <StaffShell cafeName={c.name} cafeStatus={c.status} staffName={staff.name} role={staff.role} current="settings">
      <div>
        <h1 style={{ fontSize: "1.3rem" }}>الإعدادات والدفع</h1>
        <p className="muted small">اربط بوابة الدفع وحدد موقع المقهى.</p>
      </div>
      <div className="set-layout">
        <section className="set-card">
          <div className="set-head">
            <div>
              <h2>بوابة الدفع</h2>
              <p>اشتراكات عملائك تندفع على حسابك مباشرة.</p>
            </div>
            {c.paymentKeyEnc ? <span className="pill ok">مربوط</span> : <span className="pill low">غير مربوط</span>}
          </div>
          <PaymentConnect gateways={gateways} current={c.paymentKeyEnc ? c.paymentProvider ?? "streampay" : null} mask={c.paymentAccount ?? ""} status={c.status} />
        </section>
        <section className="set-card">
          <div className="set-head">
            <div>
              <h2>موقع المقهى</h2>
              <p>عشان العميل يوصلك بسهولة.</p>
            </div>
          </div>
          <LocationForm initial={{ district: c.district ?? "", mapsUrl: c.mapsUrl ?? "", lat: c.lat, lng: c.lng }} />
        </section>
      </div>
    </StaffShell>
  );
}
