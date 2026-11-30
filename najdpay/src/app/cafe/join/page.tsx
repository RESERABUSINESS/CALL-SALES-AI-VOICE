import { redirect } from "next/navigation";
import { currentStaff } from "@/lib/auth";
import CafeJoin from "@/components/CafeJoin";
import CafeAuthShell from "@/components/CafeAuthShell";

export const dynamic = "force-dynamic";

export default async function CafeJoinPage() {
  if (await currentStaff()) redirect("/cafe");
  return (
    <CafeAuthShell current="join">
      <CafeJoin />
    </CafeAuthShell>
  );
}
