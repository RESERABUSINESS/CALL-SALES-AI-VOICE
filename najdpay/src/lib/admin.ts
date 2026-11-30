import { env } from "./env";
import { getSession } from "./session";

// المشرف داخل لو عنده جلسة صالحة ولوحة المشرف مفعّلة
export function isAdmin(): boolean {
  return !!env.adminPassword() && getSession("admin") === "admin";
}
