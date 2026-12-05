"use client";

import { useState } from "react";

type FallbackImageProps = {
  src: string;
  alt: string;
  className?: string;
};

export default function FallbackImage({ src, alt, className }: FallbackImageProps) {
  const [failed, setFailed] = useState(false);
  return (
    <img
      className={className}
      src={failed ? "/product-placeholder.svg" : src}
      alt={alt}
      onError={() => setFailed(true)}
    />
  );
}
