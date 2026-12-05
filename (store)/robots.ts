import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/account", "/cart", "/checkout", "/payment/"] },
    sitemap: "https://igrulyashop.ru/sitemap.xml",
    host: "https://igrulyashop.ru",
  };
}
