import { redirect } from "next/navigation";
import { currentStaff } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import StaffLogin from "@/components/StaffLogin";
import CafeAuthShell from "@/components/CafeAuthShell";

export const dynamic = "force-dynamic";

export default async function StaffLoginPage() {
  if (await currentStaff()) redirect("/cafe");
  return (
    <CafeAuthShell current="login">
      <StaffLogin demo={(await getSettings()).demoMode} />
    </CafeAuthShell>
  );
}
