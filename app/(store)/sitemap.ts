import type { MetadataRoute } from "next";
import type { ProductPage } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://igrulyashop.ru";
  const pages: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/legal`, changeFrequency: "monthly", priority: 0.5 },
  ];
  const apiBase = process.env.API_BASE_URL?.trim().replace(/\/+$/, "");
  if (!apiBase) return pages;
  try {
    const firstResponse = await fetch(`${apiBase}/catalog/products?page=1&page_size=100`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 3600 },
    });
    if (firstResponse.ok) {
      const firstPage = await firstResponse.json() as ProductPage;
      const pageCount = Math.ceil(firstPage.total / firstPage.page_size);
      const allProducts = [...firstPage.items];
      for (let page = 2; page <= pageCount; page += 1) {
        const response = await fetch(`${apiBase}/catalog/products?page=${page}&page_size=100`, {
          headers: { Accept: "application/json" },
          next: { revalidate: 3600 },
        });
        if (!response.ok) break;
        const catalog = await response.json() as ProductPage;
        allProducts.push(...catalog.items);
      }
      for (const product of allProducts) {
        pages.push({ url: `${base}/products/${encodeURIComponent(product.id)}`, changeFrequency: "weekly", priority: 0.8 });
      }
    }
  } catch {
    // Sitemap still exposes the storefront root when the API is temporarily unavailable.
  }
  return pages;
}
