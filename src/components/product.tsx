"use client";
import Link from "next/link";
import type { ProductCard as Card } from "@/lib/types";
import { useCart } from "./providers";
import { ProductImage } from "./product-image";

export function AddButton({ card, size = "md" }: { card: Card; size?: "md" | "lg" }) {
  const { qtyOf, setQty } = useCart();
  const qty = qtyOf(card.variantId);
  const limit = Math.min(card.stock, card.maxPerOrder);
  const base = size === "lg" ? "h-10 min-w-24 text-sm" : "h-9 min-w-20 text-xs";

  if (card.stock <= 0)
    return <span className={`${base} inline-flex items-center justify-center rounded-md bg-surface-soft px-2 text-[10px] font-medium text-text-muted`}>Out of stock</span>;
  if (qty === 0)
    return (
      <button
        onClick={(e) => {
          e.preventDefault();
          setQty(card, 1);
        }}
        className="product-tile-add"
      >
        Add
      </button>
    );
  return (
    <div className={`${base} inline-flex items-center justify-between rounded-md bg-ink px-1 font-medium text-surface`} onClick={(e) => e.preventDefault()}>
      <button aria-label="Remove one" className="product-qty-btn h-full px-2 text-lg leading-none" onClick={() => setQty(card, qty - 1)}>
        −
      </button>
      <span aria-live="polite">{qty}</span>
      <button aria-label="Add one" className="product-qty-btn h-full px-2 text-lg leading-none disabled:opacity-40" disabled={qty >= limit} onClick={() => setQty(card, qty + 1)}>
        +
      </button>
    </div>
  );
}

function ProductVisual({ card }: { card: Card }) {
  const alt = card.name;
  return (
    <div className="product-tile-image">
      <ProductImage
        card={card}
        className="w-full h-full object-cover"
        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
        alt={alt}
      />
    </div>
  );
}

export function ProductTile({ card }: { card: Card }) {
  const off = card.mrp > card.price ? Math.round(((card.mrp - card.price) / card.mrp) * 100) : 0;
  return (
    <Link href={`/p/${card.productId}`} className="product-tile group">
      {off > 0 && <span className="product-tile-discount">{off}% off</span>}
      <ProductVisual card={card} />
      <div className="product-tile-meta">
        <p className="product-tile-brand">{card.brand}</p>
        <p className="product-tile-name line-clamp-2">{card.name}</p>
        <p className="product-tile-unit">{card.unit}</p>
      </div>
      <div className="product-tile-price-row">
        <div>
          <p className="product-tile-price">{`₹${card.price}`}</p>
          {off > 0 && <p className="product-tile-mrp">{`₹${card.mrp}`}</p>}
        </div>
        <AddButton card={card} />
      </div>
    </Link>
  );
}

export function ProductGrid({ products }: { products: Card[] }) {
  if (products.length === 0) return <p className="py-16 text-center text-text-muted">No products here yet.</p>;
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {products.map((p) => (
        <ProductTile key={p.variantId} card={p} />
      ))}
    </div>
  );
}

export function ProductRail({ products }: { products: Card[] }) {
  return (
    <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 scrollbar-hide">
      {products.map((p) => (
        <div key={p.variantId} className="w-48 shrink-0 snap-start sm:w-52">
          <ProductTile card={p} />
        </div>
      ))}
    </div>
  );
}
