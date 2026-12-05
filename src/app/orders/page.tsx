import Link from "next/link";
import { redirect } from "next/navigation";
import { listOrders } from "@/lib/orders";
import { STAGE_TEXT } from "@/lib/orderSim";
import { currentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/orders");
  const orders = await listOrders(user.id);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="eyebrow text-text-muted">Orders</p>
          <h1 className="headline text-2xl lg:text-3xl text-ink">My orders</h1>
        </div>
      </div>
      {orders.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-sm text-text-muted">No orders yet.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/orders/${o.id}`} className="block rounded-md border border-border bg-surface p-5 transition-colors hover:bg-surface-soft hover:border-brand/30">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-ink">Order #{o.id}</span>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                      o.status === "delivered" ? "border-brand-100 bg-brand-50 text-brand-700" : o.status === "cancelled" ? "border-border bg-surface text-text-muted" : "border-amber-100 bg-amber-50 text-amber-800"
                    }`}
                  >
                    {STAGE_TEXT[o.status]}
                  </span>
                </div>
                <p className="mt-1 text-[10px] text-text-muted">
                  {new Date(o.placedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })} · ₹{o.total}
                </p>
                <p className="truncate mt-2 text-sm text-text-muted">{o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
