"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { PricedCart, ProductCard } from "@/lib/types";
import { useApp, useCart } from "./providers";
import { Sheet } from "./sheet";
import { SmartImage } from "./product-image";

interface Substitute {
  card: ProductCard;
  reason: string;
}

function CartVisual({ card }: { card: { name: string } }) {
  return (
    <div className="cart-drawer-item-image">
      <SmartImage
        name={card.name}
        alt={card.name}
        className="w-full h-full object-cover"
        sizes="40px"
      />
    </div>
  );
}

export function CartDrawer() {
  const { panel, openPanel, location } = useApp();
  const cart = useCart();
  const router = useRouter();
  const [priced, setPriced] = useState<PricedCart | null>(null);
  const [loading, setLoading] = useState(false);
  const [tip, setTip] = useState(0);
  const [donate, setDonate] = useState(false);
  const [subs, setSubs] = useState<Record<number, Substitute[]>>({});
  const open = panel === "cart";

  const price = useCallback(async () => {
    if (!location?.storeId || cart.items.length === 0) return setPriced(null);
    setLoading(true);
    const currentLines = cart.items.map(({ variantId, qty }) => ({ variantId, qty }));
    const res = await fetch("/api/cart/price", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lines: currentLines, tip, donate }) });
    setLoading(false);
    if (res.ok) setPriced(await res.json());
  }, [cart, tip, donate, location?.storeId]);

  useEffect(() => {
    if (open) price();
  }, [open, price]);

  useEffect(() => {
    if (!priced) return;
    for (const o of priced.outcomes) {
      if (o.status !== "capped") continue;
      const item = cart.items.find((i) => i.variantId === o.variantId);
      if (item && item.qty !== o.grantedQty) cart.setQty(item, o.grantedQty);
    }
  }, [priced, cart]);

  useEffect(() => {
    if (!priced) return;
    for (const id of priced.dropped) {
      if (subs[id]) continue;
      fetch("/api/ai/substitutes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ variantId: id }) })
        .then((r) => (r.ok ? r.json() : { substitutes: [] }))
        .then((d) => setSubs((s) => ({ ...s, [id]: d.substitutes })));
    }
  }, [priced, subs]);

  const bill = priced?.bill;
  const dropped = cart.items.filter((i) => priced?.dropped.includes(i.variantId));

  return (
    <Sheet
      open={open}
      onClose={() => openPanel(null)}
      title="Your cart"
      footer={
        bill && bill.lines.length > 0 ? (
          <button
            onClick={() => {
              openPanel(null);
              router.push("/checkout");
            }}
            className="flex w-full items-center justify-between rounded-md bg-ink px-5 py-3.5 text-surface font-semibold text-sm transition-colors hover:bg-brand"
          >
            <span className="flex flex-col items-start leading-tight">
              <span className="text-lg">{`₹${bill.grandTotal}`}</span>
              <span className="text-xs font-medium opacity-80">Total</span>
            </span>
            <span>Checkout →</span>
          </button>
        ) : null
      }
    >
      {!location?.storeId ? (
        <div className="cart-drawer-empty">
          <div className="cart-drawer-empty-icon">
            <span className="text-2xl">𛟄</span>
          </div>
          <p className="empty-text">Set your delivery location to see prices.</p>
          <button onClick={() => openPanel("location")} className="btn-primary">
            Set location
          </button>
        </div>
      ) : cart.items.length === 0 ? (
        <div className="cart-drawer-empty">
          <div className="cart-drawer-empty-icon">
            <span className="text-2xl">𛟄</span>
          </div>
          <p className="empty-text">Your cart is empty.</p>
          <button onClick={() => openPanel(null)} className="btn-primary">
            Start shopping
          </button>
        </div>
      ) : (
        <div className="cart-drawer-content">
          <section className="cart-drawer-section">
            <p className="cart-drawer-title mb-4">Delivery in {location.etaMinutes ?? "—"} minutes</p>
            <p className="cart-drawer-muted mb-4 text-xs">Shipment of {cart.count} item{cart.count > 1 ? "s" : ""}</p>
            <ul className="divide-y divide-border">
              {(bill?.lines ?? []).map((l) => (
                <li key={l.variantId} className="cart-drawer-item">
                  <CartVisual card={l} />
                  <div className="min-w-0 flex-1">
                    <p className="cart-drawer-item-name">{l.name}</p>
                    <p className="cart-drawer-item-unit">{l.unit}</p>
                    <p className="cart-drawer-item-price">{`₹${l.unitPrice}`} {l.mrp > l.unitPrice && <span className="ml-1 text-xs font-medium text-text-muted line-through">{`₹${l.mrp}`}</span>}</p>
                  </div>
                  <Stepper qty={cart.qtyOf(l.variantId)} onChange={(q) => cart.setQty({ variantId: l.variantId, name: l.name, price: l.unitPrice, emoji: l.emoji, unit: l.unit }, q)} />
                </li>
              ))}
            </ul>
            {priced?.outcomes.some((o) => o.status === "capped") && (
              <p className="mt-3 text-[10px] text-amber-800">Some quantities were reduced to what this store has in stock.</p>
            )}
          </section>

          {dropped.length > 0 && (
            <section className="cart-drawer-section-amber">
              <p className="cart-drawer-title mb-3 text-amber-900">Not available at this store</p>
              {dropped.map((d) => (
                <div key={d.variantId} className="mb-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-ink">{d.name} <span className="ml-1 text-xs text-text-muted">{d.unit}</span></span>
                    <button className="text-[10px] font-semibold text-red-700 hover:underline" onClick={() => cart.setQty(d, 0)}>
                      Remove
                    </button>
                  </div>
                  {(subs[d.variantId] ?? []).length > 0 && (
                    <div className="mt-2 space-y-1">
                      <p className="text-[10px] text-text-muted">Try instead:</p>
                      {subs[d.variantId].map((s) => (
                        <button
                          key={s.card.variantId}
                          onClick={() => {
                            cart.setQty(d, 0);
                            cart.setQty(s.card, d.qty);
                          }}
                          className="flex w-full items-center justify-between rounded-md border border-border bg-surface px-3 py-2 text-left text-sm hover:bg-surface-soft"
                        >
                          <span className="flex flex-col">
                            <span className="text-ink">{s.card.name} · {s.card.unit}</span>
                            <span className="text-[10px] text-text-muted">{s.reason}</span>
                          </span>
                          <span className="font-medium">{`₹${s.card.price}`}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </section>
          )}

          {bill && (
            <section className="cart-drawer-section text-sm">
              <h3 className="cart-drawer-title mb-3">Bill details {loading && <span className="ml-1 text-[10px] font-normal text-text-muted">updating…</span>}</h3>
              <Row label="Items total" value={bill.itemsTotal} strike={bill.mrpTotal > bill.itemsTotal ? bill.mrpTotal : undefined} />
              <Row label="Delivery charge" value={bill.deliveryFee} note={bill.deliveryFeeWaived ? "Free" : undefined} hint="Free above ₹149" />
              <Row label="Handling charge" value={bill.handlingFee} />
              {bill.smallCartFee > 0 && <Row label="Small cart charge" value={bill.smallCartFee} hint="Add items worth ₹99+ to remove" />}
              {bill.surgeFee > 0 && <Row label="High demand surge" value={bill.surgeFee} hint="Waived above ₹499" />}
              {bill.tip > 0 && <Row label="Delivery partner tip" value={bill.tip} />}
              {bill.donation > 0 && <Row label="Feeding donation" value={bill.donation} />}
              <div className="cart-drawer-total">
                <span>Grand total</span>
                <span>{`₹${bill.grandTotal}`}</span>
              </div>
              {bill.savings > 0 && <p className="cart-drawer-savings">You save ₹{bill.savings} on this order</p>}
            </section>
          )}

          <section className="cart-drawer-section text-sm">
            <h3 className="cart-drawer-title mb-3">Tip your delivery partner</h3>
            <p className="cart-drawer-muted mb-3 text-xs">100% of the tip goes to your delivery partner.</p>
            <div className="flex gap-2">
              {[20, 30, 50].map((t) => (
                <button key={t} onClick={() => setTip(tip === t ? 0 : t)} className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${tip === t ? "border-ink bg-ink text-surface" : "border-border text-text-muted"}`}>
                  ₹{t}
                </button>
              ))}
            </div>
            <label className="mt-4 flex items-center justify-between cursor-pointer">
              <span className="text-sm text-ink">Donate ₹1 to a meals-for-children charity</span>
              <input type="checkbox" checked={donate} onChange={(e) => setDonate(e.target.checked)} className="h-4 w-4 accent-brand" />
            </label>
          </section>
          <p className="px-1 text-[10px] text-text-muted">Orders can be cancelled until they are packed.</p>
        </div>
      )}
    </Sheet>
  );
}

function Row({ label, value, note, hint, strike }: { label: string; value: number; note?: string; hint?: string; strike?: number }) {
  return (
    <div className="cart-drawer-bill-row" title={hint}>
      <span className="cart-drawer-bill-label">{label}</span>
      <span className="flex items-end gap-1">
        {strike != null && <span className="mr-1 text-[10px] text-text-muted line-through">{`₹${strike}`}</span>}
        {note ? <span className="font-medium text-brand-700">{note}</span> : `₹${value}`}
      </span>
    </div>
  );
}

function Stepper({ qty, onChange }: { qty: number; onChange: (q: number) => void }) {
  return (
    <div className="cart-drawer-stepper">
      <button className="px-2" onClick={() => onChange(qty - 1)} aria-label="Remove one">
        −
      </button>
      <span className="w-4 text-center">{qty}</span>
      <button className="px-2" onClick={() => onChange(qty + 1)} aria-label="Add one">
        +
      </button>
    </div>
  );
}
