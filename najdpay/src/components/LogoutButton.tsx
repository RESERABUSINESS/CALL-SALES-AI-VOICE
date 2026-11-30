"use client";
import { useRouter } from "next/navigation";
import { call } from "./post";

export default function LogoutButton({ kind }: { kind: "customer" | "staff" }) {
  const router = useRouter();
  return (
    <button
      className="btn btn-ghost btn-sm"
      onClick={async () => {
        await call(kind === "customer" ? "/api/auth/logout" : "/api/staff/logout", "POST");
        router.push(kind === "customer" ? "/me" : "/cafe/login");
        router.refresh();
      }}
    >
      خروج
    </button>
  );
}
