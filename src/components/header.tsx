"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { useApp, useCart } from "./providers";

const CartIcon = () => (
  <svg width="16" height="18" viewBox="0 0 16 18" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M2 3.5H1.5C1.5 2.67157 2.17157 2 3 2H3.5L4.82843 6.17157C4.91958 6.40886 5.08906 6.5 5.32843 6.5H6.5L7.58579 10.7071C7.67693 11.0294 8.00223 11.25 8.32843 11.25H9.5C9.82843 11.25 10.1537 11.0294 10.2449 10.7071L11.3284 6.5H13C14.1046 6.5 15 7.39543 15 8.5V9H1V3.5ZM4 2H3.5C3.22386 2 3 2.22386 3 2.5C3 2.77614 3.22386 3 3.5 3H4V2ZM11 8.5H10.5L9.41421 12.5355C9.32307 12.8579 9.00223 13 8.67157 13H7.5L6.41421 8.96447C6.32307 8.64213 6.00223 8.5 5.67157 8.5H4V10.5H12V8.5H11ZM13 8.5C13 7.38451 12.6154 6.5 12.1291 6.5H11.1291C10.6427 6.5 10.2582 6.88451 10.2582 8.5H13V8.5ZM3 3H4V2.5C4 2.22386 4.22386 2 4.5 2H3.5C3.22386 2 3 2.22386 3 2.5V3Z" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

export function Header() {
  const { location, openPanel, userEmail } = useApp();
  const { count } = useCart();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/80 backdrop-blur-lg">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
        <Link href="/" className="shrink-0 flex items-center gap-2 text-ink">
          <img src="/logo.svg" alt="FRESIQ" width="260" height="80" className="h-10 w-auto block" />
        </Link>

        <button onClick={() => openPanel("location")} className="hidden shrink-0 flex-col items-start text-left sm:flex sm:w-56">
          <span className="text-sm font-medium text-ink">{location?.etaMinutes ? `Delivery in ${location.etaMinutes} min` : "Set delivery location"}</span>
          <span className="w-full truncate text-xs text-text-muted">{location?.label ?? "Choose where to deliver"}</span>
        </button>

        <Suspense fallback={<div className="flex-1" />}>
          <SearchBox />
        </Suspense>

        <Link href={userEmail ? "/account" : "/login"} className="hidden text-sm font-medium text-text-muted md:block">
          {userEmail ? "Account" : "Login"}
        </Link>

        <button
          onClick={() => openPanel("cart")}
          className={`flex h-10 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-semibold transition-colors ${count ? "bg-ink text-surface" : "bg-surface-soft text-text-muted border border-border"}`}
        >
          <CartIcon />
          {count ? (
            <span className="flex flex-col leading-tight">
              <span>{count} item{count > 1 ? "s" : ""}</span>
            </span>
          ) : (
            <span>Cart</span>
          )}
        </button>
      </div>
      <button onClick={() => openPanel("location")} className="block w-full truncate border-t border-border px-4 py-1.5 text-left text-xs sm:hidden">
        <b>{location?.etaMinutes ? `${location.etaMinutes} min` : "Set location"}</b> · {location?.label ?? "Choose where to deliver"}
      </button>
    </header>
  );
}

function SearchBox() {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (q.trim().length < 2) return setSuggestions([]);
    timer.current = setTimeout(async () => {
      const res = await fetch(`/api/search?suggest=${encodeURIComponent(q.trim())}`);
      if (res.ok) setSuggestions((await res.json()).suggestions);
    }, 180);
  }, [q]);

  const go = (term: string) => {
    if (!term.trim()) return;
    setOpen(false);
    router.push(`/s?q=${encodeURIComponent(term.trim())}`);
  };

  return (
    <form
      className="relative min-w-0 flex-1"
      onSubmit={(e) => {
        e.preventDefault();
        go(q);
      }}
    >
      <input
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Search products…"
        className="h-10 w-full rounded-md border border-border bg-surface px-4 text-sm outline-none focus:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-0"
        aria-label="Search products"
      />
      {open && suggestions.length > 0 && (
        <ul className="absolute left-0 right-0 top-full mt-1 overflow-hidden rounded-md border border-border bg-surface shadow-lg z-20">
          {suggestions.map((s) => (
            <li key={s}>
              <button type="button" onMouseDown={() => go(s)} className="block w-full px-4 py-2 text-left text-sm hover:bg-surface-soft">
                {s}
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
