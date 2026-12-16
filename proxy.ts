import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const token = request.cookies.get(
    "medichannel_session"
  )?.value;

  if (
    !token ||
    token.length > 3500 ||
    !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)
  ) {
    const response = NextResponse.redirect(
      new URL("/login", request.url)
    );

    response.headers.set(
      "Cache-Control",
      "no-store"
    );

    return response;
  }

  const response = NextResponse.next();

  response.headers.set(
    "Cache-Control",
    "private, no-store"
  );

  return response;
}

export const config = {
  matcher: [
    "/change-password/:path*",
    "/admin-dashboard/:path*",
    "/manager-dashboard/:path*",
    "/doctor-dashboard/:path*",
    "/dashboard/:path*",
    "/appointments/:path*",
    "/book-appointment/:path*",
    "/consultation/:path*",
    "/feedback/:path*",
    "/medical-records/:path*",
    "/notifications/:path*",
    "/profile/:path*",
    "/queue/:path*",
  ],
};