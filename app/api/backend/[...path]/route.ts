import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type RouteContext = { params: Promise<{ path: string[] }> };

const HOP_BY_HOP_HEADERS = new Set([
  "connection", "keep-alive", "proxy-authenticate", "proxy-authorization",
  "te", "trailers", "transfer-encoding", "upgrade", "host", "content-length",
]);

async function proxy(request: NextRequest, context: RouteContext) {
  const configuredBase = process.env.API_BASE_URL?.trim().replace(/\/+$/, "");
  if (!configuredBase) {
    return NextResponse.json({ detail: "API_BASE_URL не настроен в переменных Amvera." }, { status: 503 });
  }

  let baseUrl: URL;
  try {
    baseUrl = new URL(configuredBase);
    if (baseUrl.search || baseUrl.hash) {
      return NextResponse.json({ detail: "API_BASE_URL не должен содержать query-параметры или hash." }, { status: 500 });
    }
    if (baseUrl.protocol !== "https:" && baseUrl.hostname !== "localhost" && baseUrl.hostname !== "127.0.0.1") {
      return NextResponse.json({ detail: "API_BASE_URL должен использовать HTTPS." }, { status: 500 });
    }
  } catch {
    return NextResponse.json({ detail: "Некорректный API_BASE_URL." }, { status: 500 });
  }

  const { path = [] } = await context.params;
  let upstreamBase = configuredBase;
  let upstreamPath = path;
  if (path[0] === "api" && path[1] === "v1") {
    upstreamPath = path.slice(2);
  } else if (path[0] === "media") {
    // Media URLs are served from the API host root, outside /api/v1.
    upstreamBase = baseUrl.origin;
  } else {
    return NextResponse.json({ detail: "Недопустимый путь API-прокси." }, { status: 404 });
  }
  const suffix = upstreamPath.map((part) => encodeURIComponent(part)).join("/");
  const target = new URL(`${upstreamBase}${suffix ? `/${suffix}` : ""}${request.nextUrl.search}`);

  const headers = new Headers();
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) headers.set(key, value);
  });
  headers.set("X-Forwarded-Host", request.nextUrl.host);
  headers.set("X-Forwarded-Proto", request.nextUrl.protocol.replace(":", ""));

  const method = request.method.toUpperCase();
  const body = method === "GET" || method === "HEAD" ? undefined : await request.arrayBuffer();

  try {
    const upstream = await fetch(target, {
      method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
      signal: request.signal,
    });

    const responseHeaders = new Headers();
    upstream.headers.forEach((value, key) => {
      if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase()) && key.toLowerCase() !== "set-cookie") {
        responseHeaders.set(key, value);
      }
    });
    const setCookieHeaders = upstream.headers.getSetCookie?.() ?? [];
    for (const cookie of setCookieHeaders) {
      // The browser talks to this same-origin proxy, so the upstream cookie path must match it.
      responseHeaders.append(
        "set-cookie",
        cookie.replace(/Path=\/api\/v1\/auth(?=;|$)/i, "Path=/api/backend/api/v1/auth"),
      );
    }

    return new NextResponse(method === "HEAD" || upstream.status === 204 || upstream.status === 304 ? null : upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error("Backend proxy error:", error);
    return NextResponse.json({ detail: "Не удалось связаться с сервером API." }, { status: 502 });
  }
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const HEAD = proxy;
