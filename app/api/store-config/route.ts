import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function value(name: string): string {
  return process.env[name]?.trim() || "";
}

function maxSupportLink(): string {
  try {
    const url = new URL(value("SUPPORT_MAX_BOT_URL"));
    if (url.origin !== "https://max.ru" || url.username || url.password || !/^\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)) return "";
    url.search = "";
    url.hash = "";
    url.searchParams.set("start", "igrulya_site");
    return url.toString();
  } catch {
    return "";
  }
}

export async function GET() {
  const apiBase = value("API_BASE_URL");
  const mapKey = value("YANDEX_MAPS_API_KEY");

  return NextResponse.json({
    phone: value("NEXT_PUBLIC_STORE_PHONE"),
    email: value("NEXT_PUBLIC_STORE_EMAIL"),
    hours: value("NEXT_PUBLIC_STORE_HOURS"),
    vkUrl: value("NEXT_PUBLIC_STORE_VK_URL"),
    maxUrl: value("NEXT_PUBLIC_STORE_MAX_URL"),
    maxSupportUrl: maxSupportLink(),
    telegramUrl: value("NEXT_PUBLIC_STORE_TELEGRAM_URL"),
    yandexMapsApiKey: mapKey,
    apiConfigured: Boolean(apiBase),
  }, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      "Pragma": "no-cache",
      "Expires": "0",
    },
  });
}
