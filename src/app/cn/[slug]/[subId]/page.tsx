import Link from "next/link";
import { notFound } from "next/navigation";
import { LocationGate } from "@/components/location-gate";
import { ProductGrid } from "@/components/product";
import { categoryProducts, getCategories, getLocation } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function CategoryPage({ params }: { params: Promise<{ slug: string; subId: string }> }) {
  const { slug, subId } = await params;
  const loc = await getLocation();
  if (!loc?.storeId) return <LocationGate />;

  const { top, children } = await getCategories();
  const parent = top.find((c) => c.slug === slug);
  if (!parent) notFound();
  const subs = children.get(parent.id) ?? [];
  const current = subs.find((s) => s.id === Number(subId)) ?? subs[0];
  if (!current) notFound();
  const products = await categoryProducts(loc.storeId, current.id);

  return (
    <div className="page-container">
      <nav className="breadcrumbs">
        <Link href="/" className="breadcrumbs-link">
          Home
        </Link>
        <span>/</span>
        <span className="breadcrumbs-current">{parent.name}</span>
      </nav>
      <div className="flex gap-4">
        <aside className="w-24 shrink-0 sm:w-48 hidden sm:block">
          <ul className="sticky top-24 space-y-1">
            {subs.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/cn/${parent.slug}/${s.id}`}
                  className={`flex flex-col items-center gap-1 rounded-md p-2 text-center text-xs sm:flex-row sm:text-left sm:text-sm transition-colors ${
                    s.id === current.id ? "border-brand bg-brand-50 font-semibold text-brand-700" : "border-border bg-surface text-text-muted hover:bg-surface-soft hover:border-brand/30"
                  }`}
                >
                  <span className="font-black text-text-muted opacity-50">{s.name.charAt(0).toUpperCase()}</span>
                  <span>{s.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </aside>
        <section className="min-w-0 flex-1">
          <div className="page-header-section">
            <div>
              <p className="page-eyebrow">{parent.name}</p>
              <h1 className="page-title">{current.name}</h1>
            </div>
            <span className="rounded-md border border-border px-2 py-0.5 text-[10px] font-medium text-text-muted">{products.length}</span>
          </div>
          <ProductGrid products={products} />
        </section>
      </div>
    </div>
  );
}
