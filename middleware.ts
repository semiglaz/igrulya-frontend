import { NextRequest, NextResponse } from "next/server";

const ADMIN_HOST = (process.env.ADMIN_HOST || "admin.igrulyashop.ru").toLowerCase();

export function middleware(request: NextRequest) {
  const hostname = (request.headers.get("host") || request.nextUrl.hostname).split(":")[0].toLowerCase();
  if (hostname !== ADMIN_HOST) return NextResponse.next();

  const pathname = request.nextUrl.pathname;
  // API routes must bypass the admin-page rewrite. Otherwise /api/* is
  // rewritten to /admin/api/* and Next.js returns 404 for API handlers.
  if (
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/api/") ||
    pathname === "/api" ||
    pathname === "/favicon.ico"
  ) return NextResponse.next();

  const url = request.nextUrl.clone();
  if (pathname === "/robots.txt") { url.pathname = "/admin/robots.txt"; return NextResponse.rewrite(url); }
  if (pathname === "/sitemap.xml") return new NextResponse(null, { status: 404 });
  if (pathname === "/") url.pathname = "/admin";
  else if (!pathname.startsWith("/admin/" ) && pathname !== "/admin") url.pathname = `/admin${pathname}`;
  return NextResponse.rewrite(url);
}

export const config = { matcher: ["/((?!_next/static|_next/image).*)"] };
