import { redirect } from "next/navigation";
import { currentStaff } from "@/lib/auth";
import { env } from "@/lib/env";
import StaffLogin from "@/components/StaffLogin";
import CafeAuthShell from "@/components/CafeAuthShell";

export const dynamic = "force-dynamic";

export default async function StaffLoginPage() {
  if (await currentStaff()) redirect("/cafe");
  return (
    <CafeAuthShell current="login">
      <StaffLogin demo={env.demoMode} />
    </CafeAuthShell>
  );
}
