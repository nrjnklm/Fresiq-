"use client";
import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { ChatBox } from "@/components/chat";
import { rupees, useApp, useCart } from "@/components/providers";
import type { OrderView } from "@/lib/orders";
import { STAGE_TEXT, STAGES } from "@/lib/orderSim";

export default function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { aiEnabled } = useApp();
  const cart = useCart();
  const [order, setOrder] = useState<OrderView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [supportOpen, setSupportOpen] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/orders/${id}`);
    const data = await res.json();
    if (!res.ok) return setError(data.error);
    setOrder(data);
    return data as OrderView;
  }, [id]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const tick = async () => {
      const o = await load();
      if (!stopped && o?.refreshAfterMs) timer = setTimeout(tick, o.refreshAfterMs);
    };
    tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [load]);

  async function cancel() {
    if (!confirm("Cancel this order?")) return;
    const res = await fetch(`/api/orders/${id}`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) return alert(data.error);
    load();
  }

  function reorder() {
    if (!order) return;
    for (const l of order.lines) cart.setQty({ variantId: l.variant_id, name: l.name, price: Number(l.unit_price), emoji: l.emoji, unit: l.unit_label }, l.qty);
    alert("Items added to your cart.");
  }

  if (error) return <p className="py-20 text-center text-text-muted">{error === "needs_login" ? "Please log in to see this order." : error}</p>;
  if (!order) return <p className="py-20 text-center text-text-muted">Loading order…</p>;

  const live = order.status !== "delivered" && order.status !== "cancelled";
  const stageIdx = STAGES.indexOf(order.status);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link href="/orders" className="text-[10px] font-semibold text-text-muted hover:underline uppercase tracking-widest">
        ← My orders
      </Link>

      <section className={`rounded-md border border-border bg-surface p-5 text-ink ${order.status === "cancelled" ? "border-border bg-surface-soft" : ""}`}>
        <p className="text-[10px] font-semibold text-text-muted uppercase tracking-widest">Order #{order.id}</p>
        <h1 className="headline text-2xl lg:text-3xl text-ink">
          {live ? `Arriving in ~${order.minutesLeft} min` : order.status === "delivered" ? "Delivered" : "Cancelled"}
        </h1>
        <p className="text-sm text-text-muted">{order.statusText}</p>
        {order.status !== "cancelled" && (
          <div className="mt-4 flex gap-1" aria-label="Progress">
            {STAGES.slice(1).map((s, i) => (
              <div key={s} className={`h-1 flex-1 rounded-full ${i + 1 <= stageIdx ? "bg-ink" : "bg-border-soft"}`} title={STAGE_TEXT[s]} />
            ))}
          </div>
        )}
      </section>

      {order.rider && order.status !== "cancelled" && (
        <section className="flex items-center gap-3 rounded-md border border-border bg-surface p-4">
          <span className="text-[12px] font-black text-ink opacity-60">DRIVER</span>
          <div>
            <p className="font-medium text-ink">{order.rider.name} is your delivery partner</p>
            <p className="text-xs text-text-muted">★ {order.rider.rating} · from {order.storeName}</p>
          </div>
        </section>
      )}

      <section className="rounded-md border border-border bg-surface p-5 text-sm">
        <h2 className="mb-2 font-semibold text-ink uppercase tracking-widest text-[10px]">Timeline</h2>
        <ol className="space-y-2 text-xs">
          {order.events.map((e, i) => (
            <li key={i} className="flex justify-between">
              <span className="text-text-muted">{STAGE_TEXT[e.status] ?? e.status}</span>
              <span className="text-text-muted">{new Date(e.at).toLocaleTimeString("en-IN", { timeStyle: "short" })}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-md border border-border bg-surface p-5 text-sm">
        <h2 className="mb-2 font-semibold text-ink uppercase tracking-widest text-[10px]">{order.lines.length} item(s)</h2>
        {order.lines.map((l) => (
          <div key={l.variant_id} className="flex justify-between py-1">
            <span className="text-text-muted">{l.qty} × {l.name}</span>
            <span className="text-ink">{l.unit_label}</span>
            <span className="font-medium text-ink">{rupees(Number(l.unit_price) * l.qty)}</span>
          </div>
        ))}
        <div className="mt-3 space-y-1 border-t border-border pt-2 text-text-muted">
          <div className="flex justify-between">
            <span>Items</span>
            <span className="font-medium text-ink">{rupees(order.bill.itemsTotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>Fees</span>
            <span className="font-medium text-ink">{rupees(order.bill.deliveryFee + order.bill.handlingFee + order.bill.smallCartFee + order.bill.surgeFee)}</span>
          </div>
          {order.bill.tip > 0 && (
            <div className="flex justify-between">
              <span>Tip</span>
              <span className="font-medium text-ink">{rupees(order.bill.tip)}</span>
            </div>
          )}
        </div>
        <div className="mt-2 flex justify-between border-t border-border pt-2 font-bold text-ink">
          <span>Paid via {order.paymentMode}</span>
          <span>{rupees(order.bill.grandTotal)}</span>
        </div>
        <p className="mt-3 text-xs text-text-muted">
          Delivering to <b className="text-ink">{order.address.label}</b>: {order.address.line1}
          {order.address.area ? `, ${order.address.area}` : ""}
        </p>
      </section>

      <div className="flex flex-wrap gap-2">
        <button onClick={reorder} className="btn-secondary">
          Reorder
        </button>
        {(order.status === "placed" || order.status === "confirmed") && (
          <button onClick={cancel} className="rounded-md border border-red-100 bg-red-50 px-4 py-2 text-[11px] font-semibold text-red-900">
            Cancel order
          </button>
        )}
        {aiEnabled && (
          <button onClick={() => setSupportOpen((v) => !v)} className="btn-secondary">
            {supportOpen ? "Close help" : "Need help with this order?"}
          </button>
        )}
      </div>

      {supportOpen && (
        <section className="rounded-md border border-border bg-surface-soft p-5">
          <ChatBox
            intro={`Hi! I can help with order #${order.id}: missing or damaged items, refunds, delivery status or cancelling.`}
            suggestions={["An item was missing", "Where is my order?", "One item was damaged", "Cancel my order"]}
            send={async (history) => {
              const res = await fetch("/api/ai/support", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ orderId: order.id, messages: history }),
              });
              const data = await res.json();
              if (!res.ok) throw new Error(data.error);
              load();
              return data.reply;
            }}
          />
        </section>
      )}
    </div>
  );
}
