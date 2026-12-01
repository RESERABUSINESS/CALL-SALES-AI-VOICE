// فصل التطبيقين على عنوانين لما يكون فيه دومين:
// CAFE_HOST مثل cafe.najdpay.sa يفتح تطبيق المقهى من أول صفحة،
// وأي صفحة مقهى تنفتح من عنوان العملاء تنتقل لعنوان المقهى.
// بدون CAFE_HOST يشتغل التطبيقين على نفس العنوان بمسارين: / للعملاء و /cafe للمقاهي.
import { NextResponse, type NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const cafeHost = process.env.CAFE_HOST?.toLowerCase();
  if (!cafeHost) return NextResponse.next();

  const host = (req.headers.get("host") ?? "").toLowerCase();
  const { pathname, search } = req.nextUrl;
  const isCafePath = pathname === "/cafe" || pathname.startsWith("/cafe/");

  if (host === cafeHost) {
    if (pathname === "/") return NextResponse.rewrite(new URL("/cafe", req.url));
    const shared = pathname.startsWith("/api/staff") || pathname === "/api/auth/otp/send" || isCafePath || pathname.startsWith("/legal/") || pathname === "/cafe.webmanifest" || pathname === "/icon-cafe.svg";
    if (!shared) return NextResponse.redirect(new URL("/cafe", req.url));
    return NextResponse.next();
  }

  if (isCafePath) return NextResponse.redirect(`https://${cafeHost}${pathname}${search}`);
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/|favicon.ico).*)"],
};
