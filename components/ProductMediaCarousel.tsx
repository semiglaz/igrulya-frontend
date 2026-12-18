"use client";

import { useState } from "react";
import FallbackImage from "@/components/FallbackImage";
import { resolveMediaUrl } from "@/lib/api";
import type { ProductImage } from "@/lib/types";

type Props = { images: ProductImage[]; productName: string };

export default function ProductMediaCarousel({ images, productName }: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const orderedImages = [...images].sort((a, b) => a.sort_order - b.sort_order);
  const activeImage = orderedImages[activeIndex];

  function showImage(index: number) {
    setActiveIndex((index + orderedImages.length) % orderedImages.length);
  }

  if (!activeImage?.image_url) {
    return (
      <div className="product-detail-gallery">
        <div className="product-detail-placeholder" aria-label="Изображение товара отсутствует">
          <span>И</span><small>ИГРУЛЯ</small>
        </div>
      </div>
    );
  }

  const activeUrl = resolveMediaUrl(activeImage.image_url, activeImage.object_key) || "/product-placeholder.svg";
  const isVideo = activeImage.content_type?.startsWith("video/") ?? false;

  return (
    <div className="product-detail-gallery">
      <div className="product-detail-main-media">
        {isVideo ? (
          <video
            key={activeImage.object_key}
            className="product-detail-image"
            src={activeUrl}
            controls
            playsInline
            preload="metadata"
            aria-label={`Видео товара ${productName}`}
          />
        ) : (
          <FallbackImage
            key={activeImage.object_key}
            className="product-detail-image"
            src={activeUrl}
            alt={activeImage.alt_text || productName}
          />
        )}
        {orderedImages.length > 1 && (
          <>
            <button
              className="product-detail-carousel-arrow previous"
              type="button"
              aria-label="Предыдущий файл"
              onClick={() => showImage(activeIndex - 1)}
            >
              ‹
            </button>
            <button
              className="product-detail-carousel-arrow next"
              type="button"
              aria-label="Следующий файл"
              onClick={() => showImage(activeIndex + 1)}
            >
              ›
            </button>
            <span className="product-detail-carousel-count" aria-live="polite">
              {activeIndex + 1} / {orderedImages.length}
            </span>
          </>
        )}
      </div>
      {orderedImages.length > 1 && (
        <div className="product-detail-thumbnails" aria-label="Медиафайлы товара">
          {orderedImages.map((image, index) => {
            const url = resolveMediaUrl(image.image_url, image.object_key);
            if (!url) return null;
            const video = image.content_type?.startsWith("video/") ?? false;
            return (
              <button
                key={image.object_key}
                type="button"
                className={index === activeIndex ? "active" : ""}
                aria-label={`${video ? "Видео" : "Фото"} ${index + 1} из ${orderedImages.length}`}
                aria-pressed={index === activeIndex}
                onClick={() => showImage(index)}
              >
                {video ? <video src={url} muted playsInline preload="metadata" /> : <img src={url} alt="" loading="lazy" />}
                {video && <span className="product-detail-video-indicator" aria-hidden="true">▶</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
