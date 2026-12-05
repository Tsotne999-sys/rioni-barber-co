import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, hasLocale } from "@/lib/i18n";

// Sends "/" and "/book" to "/ka" and "/ka/book" (Georgian by default).
export function proxy(req: NextRequest) {
  const first = req.nextUrl.pathname.split("/")[1];
  if (hasLocale(first)) return;
  req.nextUrl.pathname = `/${DEFAULT_LOCALE}${req.nextUrl.pathname === "/" ? "" : req.nextUrl.pathname}`;
  return NextResponse.redirect(req.nextUrl);
}

export const config = {
  // Skip API routes, Next.js internals and files like favicon.ico
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
