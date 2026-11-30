"use client";
import { useRouter } from "next/navigation";
import AuthFlow from "./AuthFlow";

export default function LoginForm() {
  const router = useRouter();
  return <AuthFlow title="ادخل برقم جوالك" onDone={() => router.refresh()} />;
}
