import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, decodeSession } from "./lib/session";

/**
 * Route guard for the demo session:
 * - /dashboard/* without a session → /login?next=<path>
 * - /login with a session → /dashboard
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = decodeSession(request.cookies.get(SESSION_COOKIE)?.value);

  if (pathname.startsWith("/dashboard") && !session) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }

  // /agua/<country>/…: only uy and ar exist → real 404 status (not a soft 404).
  if (pathname.startsWith("/agua/")) {
    const code = pathname.split("/")[2];
    if (code !== "uy" && code !== "ar") {
      return NextResponse.rewrite(new URL("/__not-found", request.url), { status: 404 });
    }
    return NextResponse.next();
  }

  if (pathname === "/login" && session) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/agua/:path*"],
};
