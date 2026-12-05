import Link from "next/link";
import { notFound } from "next/navigation";
import { AddButton, ProductRail } from "@/components/product";
import { SmartImage } from "@/components/product-image";
import { getCategories, getLocation, getProduct, similarProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const loc = await getLocation();
  const data = await getProduct(loc?.storeId ?? null, id);
  if (!data) notFound();
  const { product, variants, category } = data;
  const { top } = await getCategories();
  const parent = top.find((t) => t.id === category?.parent_id);
  const similar = loc?.storeId ? await similarProducts(loc.storeId, product.category_id, product.id) : [];
  const attrs = Object.entries((product.attributes ?? {}) as Record<string, string>);

  return (
    <div className="page-container">
      <nav className="breadcrumbs mb-4">
        <Link href="/" className="breadcrumbs-link">
          Home
        </Link>
        <span>/</span>
        {parent && (
          <>
            <Link href={`/cn/${parent.slug}/${category?.id}`} className="breadcrumbs-link">
              {category?.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="breadcrumbs-current">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <div className="product-detail-image-wrapper">
            <SmartImage
              name={product.name}
              alt={product.name}
              className="product-detail-image"
              priority
              sizes="(max-width: 768px) 100vw, 33vw"
            />
          </div>
          {variants.length > 0 && (
            <div className="mt-4 flex gap-2">
              {variants.slice(0, 4).map((v) => (
                <button
                  key={v.variantId}
                  className="product-detail-variant-button"
                >
                  {v.unit.charAt(0)}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div>
            <h1 className="headline text-3xl lg:text-5xl text-ink leading-tight">{product.name}</h1>
            <p className="mt-2 text-base font-medium text-brand-700">{product.brand}</p>
          </div>

          {!loc?.storeId ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-5 text-sm">
              <p className="font-medium text-amber-900">Set your delivery location to see price and availability.</p>
            </div>
          ) : variants.length === 0 ? (
            <div className="rounded-lg border border-border bg-surface p-5 text-sm">
              <p className="text-text-muted">Not sold at your nearest store.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="product-detail-section-title">Select unit</p>
              {variants.map((v) => (
                <div key={v.variantId} className="product-detail-variant-group group">
                  <div>
                    <p className="product-detail-variant-unit">{v.unit}</p>
                    <p className="mt-0.5 text-sm">
                      <span className="product-detail-variant-price">{`₹${v.price}`}</span>
                      {v.mrp > v.price && (
                        <>
                          <span className="product-detail-variant-mrp">{`MRP ₹${v.mrp}`}</span>
                          <span className="product-detail-variant-discount">{Math.round(((v.mrp - v.price) / v.mrp) * 100)}% off</span>
                        </>
                      )}
                    </p>
                    <p className="mt-1 text-[10px] text-text-muted">Inclusive of all taxes</p>
                  </div>
                  <AddButton card={v} size="lg" />
                </div>
              ))}
            </div>
          )}

          <div className="space-y-3">
            <h2 className="product-detail-section-title">Product details</h2>
            <p className="product-detail-description">{product.description}</p>
            {attrs.length > 0 && (
              <dl className="product-detail-dl">
                {attrs.map(([k, v]) => (
                  <div key={k}>
                    <dt className="product-detail-dt">{k.replace(/_/g, " ")}</dt>
                    <dd className="product-detail-dd">{String(v)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
      </div>

      {similar.length > 0 && (
        <section className="similar-products-section">
          <div className="page-header-section mb-6">
            <h2 className="product-detail-rail-title">Complementary picks</h2>
          </div>
          <ProductRail products={similar} />
        </section>
      )}
    </div>
  );
}
