import Link from "next/link";
import StaffLogin from "@/components/StaffLogin";

export default function StaffLoginPage() {
  return (
    <main className="page narrow">
      <div className="top"><Link className="brand" href="/">نجد باي</Link></div>
      <StaffLogin />
    </main>
  );
}
