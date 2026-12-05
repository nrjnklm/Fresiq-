"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import type { Block } from "@/lib/blocks";
import type { ProductCard } from "@/lib/types";
import { categoryVisual } from "@/lib/product-images";
import { ProductGrid, ProductRail } from "./product";
import { useApp } from "./providers";

export function BlockRenderer({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-16 lg:space-y-24">
      {blocks.map((b) => {
        switch (b.type) {
          case "hero_banner":
            return <HeroBanner key={b.id} data={b.data} />;
          case "ai_promo":
            return <AiPromo key={b.id} title={b.data.title} examples={b.data.examples} />;
          case "category_grid":
            return <CategoryGrid key={b.id} data={b.data} />;
          case "product_rail":
            return <ProductRailBlock key={b.id} data={b.data} />;
          case "product_grid":
            return <ProductGridBlock key={b.id} data={b.data} />;
          case "notice":
            return <Notice key={b.id} data={b.data} />;
          default:
            return null;
        }
      })}
    </div>
  );
}

function HeroBanner({ data }: { data: { title: string; subtitle: string; cta?: { label: string; href: string }; tone: string } }) {
  const img = "/products/cat-produce.jpg";
  const [failed, setFailed] = useState(false);

  return (
    <section className="hero-section group">
      <div className="absolute inset-0 z-0">
        {failed ? (
          <div className="hero-image hero-image-fallback" aria-hidden="true">
            <span className="text-7xl select-none">🥬</span>
          </div>
        ) : (
          <Image
            src={img}
            alt=""
            className="hero-image"
            fill
            sizes="100vw"
            priority
            onError={() => setFailed(true)}
          />
        )}
        <div className="hero-overlay" />
      </div>
      <div className="hero-content">
        <div className="flex-1">
          <p className="hero-eyebrow">New season</p>
          <h1 className="hero-title">{data.title}</h1>
          <p className="hero-subtitle">{data.subtitle}</p>
          {data.cta && (
            <Link href={data.cta.href} className="btn-primary">
              {data.cta.label}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

function CategoryGrid({ data }: { data: { title: string; items: { name: string; emoji: string; href: string }[] } }) {
  return (
    <section className="grid-premium">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <p className="eyebrow mb-2 text-text-muted">Curated aisles</p>
          <h2 className="headline text-2xl lg:text-3xl text-ink">Shop by category</h2>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
        {data.items.map((c) => (
          <CategoryCard key={c.href} name={c.name} href={c.href} />
        ))}
      </div>
    </section>
  );
}

function CategoryCard({ name, href }: { name: string; href: string }) {
  const visual = categoryVisual(name);
  const [failed, setFailed] = useState(false);
  return (
    <Link href={href} className="category-item group">
      <div className="relative aspect-square overflow-hidden" style={{ background: visual.color }}>
        {failed ? (
          <div className="flex h-full w-full items-center justify-center">
            <span className="text-4xl select-none" aria-hidden="true">
              {visual.emoji}
            </span>
          </div>
        ) : (
          <Image
            src={visual.url}
            alt=""
            className="category-image"
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 12vw"
            onError={() => setFailed(true)}
          />
        )}
        <div className="category-gradient" />
        <p className="category-label">{name}</p>
      </div>
    </Link>
  );
}

function ProductRailBlock({ data }: { data: { title: string; seeAllHref?: string; products: ProductCard[] } }) {
  return (
    <section>
      <div className="product-block-header">
        <div>
          <p className="eyebrow mb-1 text-text-muted">From our shelves</p>
          <h2 className="product-block-title">{data.title}</h2>
        </div>
        {data.seeAllHref && (
          <Link href={data.seeAllHref} className="btn-ghost">
            View all
          </Link>
        )}
      </div>
      <ProductRail products={data.products} />
    </section>
  );
}

function ProductGridBlock({ data }: { data: { title?: string; products: ProductCard[] } }) {
  if (data.products.length === 0) return null;
  return (
    <section>
      {data.title && (
        <div className="product-block-header">
          <h2 className="product-block-title">{data.title}</h2>
        </div>
      )}
      <ProductGrid products={data.products} />
    </section>
  );
}

function Notice({ data }: { data: { text: string; tone: "info" | "warning" } }) {
  return (
    <p className={`notice ${data.tone === "warning" ? "notice-warning" : "notice-info"}`}>
      {data.text}
    </p>
  );
}

function AiPromo({ title, examples }: { title: string; examples: string[] }) {
  const { openPanel } = useApp();
  return (
    <section className="ai-promo">
      <div>
        <p className="eyebrow mb-2 text-text-muted">Intelligent assistant</p>
        <h2 className="headline text-lg lg:text-xl text-ink">{title}</h2>
        <p className="mt-1 text-sm text-text-muted">Try: {examples.map((e) => `“${e}”`).join(" · ")}</p>
      </div>
      <button onClick={() => openPanel("chat")} className="btn-primary">
        Ask the assistant
      </button>
    </section>
  );
}
