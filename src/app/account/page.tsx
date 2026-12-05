"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useApp } from "@/components/providers";
import { supabaseBrowser } from "@/lib/supabase/browser";

interface Address {
  id: number;
  label: string;
  line1: string;
  area: string;
}

export default function AccountPage() {
  const { userEmail } = useApp();
  const router = useRouter();
  const [addresses, setAddresses] = useState<Address[]>([]);

  useEffect(() => {
    if (!userEmail) return;
    fetch("/api/addresses")
      .then((r) => r.json())
      .then((d) => setAddresses(d.addresses ?? []));
  }, [userEmail]);

  if (!userEmail)
    return (
      <div className="py-20 text-center">
        <Link href="/login?next=/account" className="btn-primary">
          Log in
        </Link>
      </div>
    );

  async function remove(id: number) {
    await fetch(`/api/addresses?id=${id}`, { method: "DELETE" });
    setAddresses((a) => a.filter((x) => x.id !== id));
  }

  async function logout() {
    const sb = supabaseBrowser();
    if (!sb) return;
    await sb.auth.signOut();
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <section className="rounded-md border border-border bg-surface p-5">
        <p className="text-[10px] font-semibold text-text-muted uppercase tracking-widest">Account</p>
        <p className="text-lg font-medium text-ink">{userEmail}</p>
      </section>
      <nav className="grid grid-cols-2 gap-3">
        <Link href="/orders" className="rounded-md border border-border bg-surface p-4 text-left font-medium text-ink transition-colors hover:bg-surface-soft hover:border-brand/30">
          My orders
        </Link>
        <button onClick={logout} className="rounded-md border border-border bg-surface p-4 text-left font-medium text-ink transition-colors hover:bg-surface-soft hover:border-brand/30">
          Log out
        </button>
      </nav>
      <section className="rounded-md border border-border bg-surface p-5">
        <p className="text-[10px] font-semibold text-text-muted uppercase tracking-widest">Saved addresses</p>
        {addresses.length === 0 ? (
          <p className="text-sm text-text-muted">No addresses yet. You can add one at checkout.</p>
        ) : (
          <ul className="divide-y divide-border">
            {addresses.map((a) => (
              <li key={a.id} className="flex items-center justify-between py-3 text-sm">
                <span className="text-text-muted">
                  <b className="text-ink">{a.label}</b> · {a.line1}
                  {a.area ? `, ${a.area}` : ""}
                </span>
                <button onClick={() => remove(a.id)} className="text-[10px] font-semibold text-red-900">
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
