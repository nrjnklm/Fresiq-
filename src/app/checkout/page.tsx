"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { rupees, useApp, useCart } from "@/components/providers";
import type { Bill, PricedCart } from "@/lib/types";

interface Address {
  id: number;
  label: string;
  line1: string;
  area: string;
  lat: number;
  lng: number;
}

type Step = "address" | "pay";
const METHODS = ["UPI", "Card", "Netbanking", "Cash"] as const;

export default function CheckoutPage() {
  const router = useRouter();
  const { userEmail, setLocation } = useApp();
  const cart = useCart();
  const [addresses, setAddresses] = useState<Address[] | null>(null);
  const [addressId, setAddressId] = useState<number | null>(null);
  const [step, setStep] = useState<Step>("address");
  const [session, setSession] = useState<{ sessionId: string; amount: number; bill: Bill; etaMinutes: number } | null>(null);
  const [method, setMethod] = useState<(typeof METHODS)[number] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [changed, setChanged] = useState<PricedCart | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!userEmail) return;
    fetch("/api/addresses")
      .then((r) => r.json())
      .then((d) => setAddresses(d.addresses ?? []));
  }, [userEmail]);

  if (!userEmail)
    return (
      <Centered>
        <p className="text-sm font-medium text-ink mb-1">Please sign in to place your order.</p>
        <Link href="/login?next=/checkout" className="btn-primary">
          Sign in
        </Link>
      </Centered>
    );
  if (cart.items.length === 0 && !session)
    return (
      <Centered>
        <p className="text-sm font-medium text-ink mb-1">Your cart is empty.</p>
        <Link href="/" className="btn-primary">
          Start shopping
        </Link>
      </Centered>
    );

  async function openSession(id: number) {
    setBusy(true);
    setError(null);
    setChanged(null);
    const addr = addresses?.find((a) => a.id === id);
    if (addr) await setLocation({ lat: addr.lat, lng: addr.lng, label: `${addr.label} - ${addr.line1}`, addressId: addr.id }).catch(() => {});
    const res = await fetch("/api/checkout/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ addressId: id, lines: cart.items.map(({ variantId, qty }) => ({ variantId, qty })) }),
    });
    const data = await res.json();
    setBusy(false);
    if (res.ok) {
      setSession(data);
      setStep("pay");
    } else if (data.code === "cart_changed") {
      setChanged(data.priced);
    } else setError(data.error);
  }

  function acceptChanges() {
    if (!changed) return;
    cart.replaceLines(changed.bill.lines.map((l) => ({ variantId: l.variantId, qty: l.qty })));
    setChanged(null);
  }

  async function pay(outcome: "success" | "fail") {
    if (!session || !method) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/checkout/pay", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId: session.sessionId, method, outcome }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setError(data.error);
    cart.clear();
    router.push(`/orders/${data.orderId}`);
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-[1fr_360px]">
      <div className="space-y-5">
        {step === "address" ? (
          <section className="rounded-md border border-border bg-surface p-6">
            <p className="eyebrow mb-2 text-text-muted">Delivery</p>
            <h1 className="headline text-2xl lg:text-3xl text-ink">Select delivery address</h1>
            {addresses === null ? (
              <p className="text-text-muted">Loading…</p>
            ) : (
              <ul className="space-y-3">
                {addresses.map((a) => (
                  <li key={a.id}>
                    <label className={`flex cursor-pointer gap-4 rounded-md border p-4 ${addressId === a.id ? "border-ink bg-brand-50" : "border-border bg-surface"}`}>
                      <input type="radio" name="addr" className="mt-0.5 accent-brand" checked={addressId === a.id} onChange={() => setAddressId(a.id)} />
                      <div className="flex-1">
                        <p className="font-medium text-ink">{a.label}</p>
                        <p className="text-xs text-text-muted">
                          {a.line1}
                          {a.area ? `, ${a.area}` : ""}
                        </p>
                      </div>
                    </label>
                  </li>
                ))}
              </ul>
            )}
            <NewAddress
              onSaved={(a) => {
                setAddresses((prev) => [a, ...(prev ?? [])]);
                setAddressId(a.id);
              }}
            />
            {changed && (
              <div className="mt-4 rounded-md border border-amber-100 bg-amber-50 p-4 text-sm">
                <p className="font-medium text-amber-900">The store for this address has different stock.</p>
                <p className="mb-2">{changed.bill.lines.length} item(s) are available there, total {rupees(changed.bill.grandTotal)}.</p>
                <button onClick={acceptChanges} className="rounded-md border border-amber-300 bg-amber-100 px-3 py-1.5 text-[10px] font-semibold text-amber-900">
                  Accept updated cart
                </button>
              </div>
            )}
            <button
              disabled={!addressId || busy}
              onClick={() => addressId && openSession(addressId)}
              className="mt-5 h-11 w-full rounded-md bg-ink font-medium text-sm text-surface transition-colors hover:bg-brand disabled:opacity-50"
            >
              {busy ? "Checking your cart…" : "Continue to payment"}
            </button>
          </section>
        ) : (
          <section className="rounded-md border border-border bg-surface p-6">
            <button onClick={() => setStep("address")} className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-text-muted hover:underline">
              ← Change address
            </button>
            <p className="eyebrow mb-2 text-text-muted">Payment</p>
            <h1 className="headline text-2xl lg:text-3xl text-ink">Select payment method</h1>
            <div className="space-y-3">
              {METHODS.map((m) => (
                <label key={m} className={`flex cursor-pointer items-center gap-3 rounded-md border p-4 ${method === m ? "border-ink bg-brand-50" : "border-border bg-surface"}`}>
                  <input type="radio" name="pm" className="accent-brand" checked={method === m} onChange={() => setMethod(m)} />
                  <span className="font-medium text-ink">{m === "Cash" ? "Cash on delivery" : m}</span>
                </label>
              ))}
            </div>
            <p className="mt-3 text-[10px] text-text-muted">This is a demo: no real payment is taken.</p>
            <button disabled={!method || busy} onClick={() => pay("success")} className="mt-5 h-11 w-full rounded-md bg-ink font-medium text-sm text-surface transition-colors hover:bg-brand disabled:opacity-50">
              {busy ? "Processing…" : `Pay ${rupees(session?.amount ?? 0)}`}
            </button>
            <button disabled={!method || busy} onClick={() => pay("fail")} className="mt-2 w-full text-[10px] font-medium text-text-muted underline disabled:opacity-50">
              Simulate a failed payment
            </button>
          </section>
        )}
        {error && <p className="rounded-md border border-red-100 bg-red-50 p-4 text-sm text-red-900">{error}</p>}
      </div>

      <aside className="h-fit rounded-md border border-border bg-surface p-6 text-sm">
        <h2 className="mb-4 font-medium text-ink">Order summary</h2>
        {session ? (
          <>
            {session.bill.lines.map((l) => (
              <div key={l.variantId} className="flex justify-between py-2 text-sm">
                <span className="text-text-muted">{l.qty} × {l.name} <span className="ml-1 text-[10px]">{l.unit}</span></span>
                <span className="font-medium text-ink">{rupees(l.lineTotal)}</span>
              </div>
            ))}
            <div className="mt-3 space-y-1.5 border-t border-border pt-2 text-text-muted">
              <Line k="Items" v={session.bill.itemsTotal} />
              <Line k="Delivery" v={session.bill.deliveryFee} />
              <Line k="Handling" v={session.bill.handlingFee} />
              {session.bill.smallCartFee > 0 && <Line k="Small cart" v={session.bill.smallCartFee} />}
              {session.bill.surgeFee > 0 && <Line k="Surge" v={session.bill.surgeFee} />}
            </div>
            <div className="mt-3 flex justify-between border-t border-border pt-2 text-base font-bold text-ink">
              <span>To pay</span>
              <span>{rupees(session.amount)}</span>
            </div>
            <p className="mt-2 text-[10px] text-text-muted">Arriving in about {session.etaMinutes} minutes.</p>
          </>
        ) : (
          <>
            {cart.items.map((i) => (
              <div key={i.variantId} className="flex justify-between py-2 text-sm">
                <span className="text-text-muted">{i.qty} × {i.name}</span>
                <span className="font-medium text-ink">{rupees(i.qty * i.price)}</span>
              </div>
            ))}
            <p className="mt-3 text-[10px] text-text-muted">The final price is confirmed once you pick an address.</p>
          </>
        )}
      </aside>
    </div>
  );
}

function NewAddress({ onSaved }: { onSaved: (a: Address) => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ label: "Home", line1: "", area: "", lat: "", lng: "" });
  const [error, setError] = useState<string | null>(null);
  const [geoBusy, setGeoBusy] = useState(false);

  async function geocodeFromForm() {
    const q = `${form.line1}${form.area ? ", " + form.area : ""}`.trim();
    if (!q) return;
    setGeoBusy(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&countrycodes=in&accept-language=en&limit=1`,
        { headers: { "User-Agent": "FRESIQ/1.0" } },
      );
      if (!res.ok) throw new Error("Geocode failed");
      const data = await res.json();
      const r = (data ?? [])[0];
      if (r && r.address?.country_code?.toLowerCase() === "in") {
        setForm((f) => ({ ...f, lat: String(r.lat), lng: String(r.lon) }));
      } else {
        setError("No Indian address found. Please enter a more specific address.");
      }
    } catch {
      setError("Could not look up coordinates. Enter lat/lng manually or use the location picker.");
    } finally {
      setGeoBusy(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const lat = Number(form.lat);
    const lng = Number(form.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return setError("Please enter valid coordinates (use Find to look up an address).");
    }
    const res = await fetch("/api/addresses", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ label: form.label, line1: form.line1, area: form.area, lat, lng }),
    });
    const data = await res.json();
    if (!res.ok) return setError(data.error);
    onSaved(data.address);
    setOpen(false);
  }

  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="mt-3 text-sm font-medium text-ink hover:underline">
        + Add a new address
      </button>
    );
  return (
    <form onSubmit={save} className="mt-3 space-y-3 rounded-md border border-border p-4 text-sm">
      <div className="flex gap-2">
        {["Home", "Work", "Other"].map((l) => (
          <button type="button" key={l} onClick={() => setForm({ ...form, label: l })} className={`rounded-full border px-3 py-1 text-[10px] font-medium ${form.label === l ? "border-ink bg-brand-50 text-ink" : "border-border text-text-muted"}`}>
            {l}
          </button>
        ))}
      </div>
      <input
        required
        minLength={3}
        value={form.line1}
        onChange={(e) => setForm({ ...form, line1: e.target.value })}
        placeholder="Flat / house no., building, street"
        className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      />
      <input
        value={form.area}
        onChange={(e) => setForm({ ...form, area: e.target.value })}
        placeholder="Area / locality / city (e.g. Gachibowli, Hyderabad)"
        className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      />
      <div className="flex gap-2">
        <input
          value={form.lat}
          onChange={(e) => setForm({ ...form, lat: e.target.value })}
          placeholder="Lat"
          className="flex-1 h-10 rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        />
        <input
          value={form.lng}
          onChange={(e) => setForm({ ...form, lng: e.target.value })}
          placeholder="Lng"
          className="flex-1 h-10 rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        />
        <button type="button" onClick={geocodeFromForm} disabled={geoBusy} className="px-3 py-2 rounded-md border border-border bg-surface text-sm text-ink disabled:opacity-50 hover:bg-surface-soft">
          {geoBusy ? "Finding…" : "Find"}
        </button>
      </div>
      {error && <p className="text-[10px] text-red-900">{error}</p>}
      <button className="h-10 w-full rounded-md bg-ink font-medium text-sm text-surface transition-colors hover:bg-brand">
        Save address
      </button>
    </form>
  );
}

const Line = ({ k, v }: { k: string; v: number }) => (
  <div className="flex justify-between text-sm">
    <span className="text-text-muted">{k}</span>
    <span className="font-medium text-ink">{v === 0 ? "Free" : rupees(v)}</span>
  </div>
);

const Centered = ({ children }: { children: React.ReactNode }) => <div className="flex flex-col items-center gap-4 py-20 text-center">{children}</div>;
