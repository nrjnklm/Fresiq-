"use client";

import Image from "next/image";
import { useState } from "react";
import type { ProductCard } from "@/lib/types";
import { productImageFor, productFallbackMeta } from "@/lib/product-images";

interface SmartImageProps {
  name: string;
  image?: string | null;
  className?: string;
  alt?: string;
  sizes?: string;
  priority?: boolean;
}

/**
 * Renders a product photograph and, if it cannot load, a polished category-tinted
 * panel with an emoji — never a broken-image icon or raw alt text. Works the same
 * in light and dark themes.
 */
export function SmartImage({ name, image, className, alt, sizes, priority }: SmartImageProps) {
  const [failed, setFailed] = useState(false);
  const src = image ?? productImageFor(name);
  const ariaLabel = alt ?? name;

  if (failed) {
    const fb = productFallbackMeta(name);
    return (
      <div
        className={className}
        role="img"
        aria-label={ariaLabel}
        style={{
          background: fb.color,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <span className="text-3xl sm:text-4xl select-none" aria-hidden="true">
          {fb.emoji}
        </span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={ariaLabel}
      className={className}
      sizes={sizes}
      priority={priority}
      fill
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

export function ProductImage({
  card,
  className,
  alt,
  sizes,
  priority,
}: {
  card: ProductCard;
  className?: string;
  alt?: string;
  sizes?: string;
  priority?: boolean;
}) {
  return (
    <SmartImage
      name={card.name}
      image={card.image}
      className={className}
      alt={alt}
      sizes={sizes}
      priority={priority}
    />
  );
}