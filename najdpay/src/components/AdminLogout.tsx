"use client";
import { useRouter } from "next/navigation";
import { call } from "./post";

export default function AdminLogout() {
  const router = useRouter();
  return (
    <button className="btn btn-ghost btn-sm" onClick={async () => { await call("/api/admin/logout", "POST"); router.push("/admin/login"); router.refresh(); }}>
      خروج
    </button>
  );
}
