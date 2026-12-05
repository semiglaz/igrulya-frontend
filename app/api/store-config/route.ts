import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function value(name: string): string {
  return process.env[name]?.trim() || "";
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
