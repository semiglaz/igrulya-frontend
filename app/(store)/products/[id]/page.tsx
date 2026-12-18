import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import ProductReviews from "@/components/ProductReviews";
import ProductDetailActions from "@/components/ProductDetailActions";
import ProductMediaCarousel from "@/components/ProductMediaCarousel";
import type { Product } from "@/lib/types";

function getApiBase() {
  const value = process.env.API_BASE_URL?.trim().replace(/\/+$/, "");
  if (!value) throw new Error("API_BASE_URL не настроен в переменных Amvera.");
  return value;
}

async function getProduct(id: string): Promise<Product | null> {
  try {
    const response = await fetch(`${getApiBase()}/catalog/products/${encodeURIComponent(id)}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`API вернул ${response.status}`);
    return await response.json() as Product;
  } catch {
    throw new Error("Не удалось загрузить товар. Проверьте доступность каталога и попробуйте позже.");
  }
}

function formatPrice(value: string | number, currency: string) {
  return new Intl.NumberFormat("ru-RU", { style: "currency", currency: currency || "RUB", maximumFractionDigits: 2 }).format(Number(value));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) return { title: "Товар не найден | ИГРУЛЯ", robots: { index: false, follow: false } };
  const description = product.description?.trim() || `Купить «${product.name}» в интернет-магазине ИГРУЛЯ.`;
  return {
    title: `${product.name} | ИГРУЛЯ`,
    description: description.slice(0, 160),
    alternates: { canonical: `/products/${encodeURIComponent(product.id)}` },
    openGraph: { title: `${product.name} | ИГРУЛЯ`, description: description.slice(0, 160), type: "website", images: product.images?.[0]?.image_url ? [product.images[0].image_url] : [] },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();
  const images = [...(product.images || [])].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <main>
      <SiteHeader />
      <div className="product-detail-wrap">
        <nav className="breadcrumbs" aria-label="Навигационная цепочка">
          <Link href="/">Главная</Link><span aria-hidden="true">/</span><Link href="/#catalog">Каталог</Link><span aria-hidden="true">/</span><span aria-current="page">{product.name}</span>
        </nav>
        <article className="product-detail-card" data-reveal="up">
          <ProductMediaCarousel key={product.id} images={images} productName={product.name} />
          <div className="product-detail-info">
            <span className="eyebrow">ТОВАР ИЗ КАТАЛОГА</span>
            {product.article && <span className="product-detail-article">АРТИКУЛ {product.article}</span>}
            <h1>{product.name}</h1>
            <p className="product-detail-description">{product.description || "Подробное описание этого товара пока не добавлено."}</p>
            <div className="product-detail-price-block">
              {product.old_price != null && Number(product.old_price) > Number(product.retail_price) && <span className="product-discount-badge">−{Math.round((Number(product.old_price)-Number(product.retail_price))/Number(product.old_price)*100)}%</span>}
              <div className="product-detail-price-line">
                <div className="product-detail-price">{formatPrice(product.retail_price, product.currency)}</div>
                {product.old_price != null && Number(product.old_price) > Number(product.retail_price) && <del className="product-detail-old-price">{formatPrice(product.old_price, product.currency)}</del>}
              </div>
            </div>
            <ProductDetailActions productId={product.id} productName={product.name} />
            <div className="product-detail-note"><strong>Доставка</strong><span>Доставка осуществляется до выбранного пункта выдачи и включена в стоимость заказа.</span></div>
            <Link className="back-to-catalog" href="/#catalog">← Вернуться в каталог</Link>
          </div>
        </article>
      </div>
      <ProductReviews productId={product.id}/>
      
    </main>
  );
}
