"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { LocationGate } from "@/components/location-gate";
import { ProductGrid } from "@/components/product";
import { useApp } from "@/components/providers";
import type { ProductCard } from "@/lib/types";

interface Result {
  mode: "keyword" | "ai";
  answer: string | null;
  groups: { term: string; products: ProductCard[] }[];
}

export default function SearchPage() {
  return (
    <Suspense>
      <Search />
    </Suspense>
  );
}

function Search() {
  const q = useSearchParams().get("q") ?? "";
  const { location, aiEnabled } = useApp();
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!q || !location?.storeId) return;
    setLoading(true);
    setError(null);
    fetch("/api/ai/search", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q }) })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        setResult(d);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [q, location?.storeId]);

  if (!location?.storeId) return <LocationGate />;
  if (!q) return (
    <div className="page-container py-20 text-center">
      <p className="page-eyebrow">Search</p>
      <p className="empty-text">Type in the search box to find products{aiEnabled ? ", or describe what you need." : "."}</p>
    </div>
  );

  return (
    <div className="page-container">
      <div className="page-header-section">
        <div>
          <p className="page-eyebrow">Search results</p>
          <h1 className="page-title">Results for “{q}”</h1>
        </div>
      </div>
      {loading && <p className="text-sm text-text-muted">{q.split(/\s+/).length > 2 && aiEnabled ? "Understanding your request…" : "Searching…"}</p>}
      {error && <p className="rounded-md border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-900">{error}</p>}
      {result?.answer && <p className="rounded-md border border-brand-100 bg-brand-50 px-3 py-2 text-sm text-brand-700">{result.answer}</p>}
      {result &&
        (result.groups.every((g) => g.products.length === 0) ? (
          <div className="page-container py-20 text-center">
            <p className="empty-text">No products found. Try a different word.</p>
          </div>
        ) : (
          result.groups.map((g) => (
            <section key={g.term}>
              {result.mode === "ai" && <h2 className="mb-2 font-semibold text-ink uppercase tracking-widest text-[10px]">{g.term}</h2>}
              <ProductGrid products={g.products} />
            </section>
          ))
        ))}
    </div>
  );
}
