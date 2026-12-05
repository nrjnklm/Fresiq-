"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { CartLine } from "@/lib/types";
import { useApp, useCart } from "./providers";
import { Sheet } from "./sheet";

interface Turn {
  role: "user" | "assistant";
  content: string;
}

export function ChatBox({
  intro,
  suggestions,
  send,
}: {
  intro: string;
  suggestions: string[];
  send: (history: Turn[]) => Promise<string>;
}) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), [turns, busy]);

  async function submit(text: string) {
    if (!text.trim() || busy) return;
    const history: Turn[] = [...turns, { role: "user", content: text.trim() }];
    setTurns(history);
    setInput("");
    setBusy(true);
    try {
      const reply = await send(history);
      setTurns([...history, { role: "assistant", content: reply }]);
    } catch (e) {
      setTurns([...history, { role: "assistant", content: `Something went wrong. ${(e as Error).message}` }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto p-5 pb-2">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-50 shrink-0">
            <span className="text-xs font-bold text-brand-700">F</span>
          </div>
          <p className="text-sm text-text-muted leading-relaxed">{intro}</p>
        </div>
        {turns.length === 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {suggestions.map((s) => (
              <button key={s} onClick={() => submit(s)} className="rounded-md border border-border bg-surface px-3.5 py-2 text-left text-sm font-medium text-ink transition-colors hover:bg-surface-soft hover:border-brand/30">
                {s}
              </button>
            ))}
          </div>
        )}
        {turns.map((t, i) => (
          <Bubble key={i} role={t.role}>
            {t.content}
          </Bubble>
        ))}
        {busy && (
          <Bubble role="assistant">
            <span className="flex items-center gap-1.5 text-sm text-text-muted">Working<span className="animate-pulse">.</span></span>
          </Bubble>
        )}
        <div ref={endRef} />
      </div>
      <form
        className="flex gap-3 border-t border-border bg-surface p-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask FRESIQ…"
          className="flex-1 rounded-md border border-border bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          aria-label="Message"
        />
        <button disabled={busy || !input.trim()} className="btn-primary disabled:opacity-50">
          Send
        </button>
      </form>
    </div>
  );
}

function Bubble({ role, children }: { role: Turn["role"]; children: React.ReactNode }) {
  return (
    <div className={`flex ${role === "user" ? "justify-end" : "justify-start"}`}>
      <p className={`max-w-[85%] whitespace-pre-wrap rounded-xl px-4 py-3 text-sm leading-relaxed ${role === "user" ? "bg-ink text-surface" : "bg-surface-soft border border-border text-ink shadow-sm"}`}>{children}</p>
    </div>
  );
}

export function ShoppingAssistant() {
  const { aiEnabled, panel, openPanel, location } = useApp();
  const cart = useCart();
  const router = useRouter();
  if (!aiEnabled) return null;

  async function send(history: Turn[]) {
    if (!location?.storeId) {
      openPanel("location");
      throw new Error("Please set your delivery location first.");
    }
    const res = await fetch("/api/ai/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: history, cart: cart.items.map(({ variantId, qty }) => ({ variantId, qty })) }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "Assistant unavailable");
    await applyCart(data.cart as CartLine[]);
    if (data.uiActions?.some((a: { type: string }) => a.type === "open_checkout")) {
      openPanel(null);
      router.push("/checkout");
    }
    return data.reply as string;
  }

  async function applyCart(lines: CartLine[]) {
    const res = await fetch("/api/cart/price", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lines }) });
    if (!res.ok) return cart.replaceLines(lines);
    const priced = await res.json();
    const known = new Map<number, { name: string; price: number; emoji: string; unit: string }>(
      priced.bill.lines.map((l: { variantId: number; name: string; unitPrice: number; emoji: string; unit: string }) => [l.variantId, { name: l.name, price: l.unitPrice, emoji: l.emoji, unit: l.unit }]),
    );
    cart.replaceLines(lines, known);
  }

  return (
    <>
      {panel !== "chat" && (
        <button
          onClick={() => openPanel("chat")}
          className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full bg-ink px-5 py-3 font-semibold text-surface shadow-xl hover:bg-brand transition-colors"
          aria-label="Open assistant"
        >
          FRESIQ Assistant
        </button>
      )}
      <Sheet open={panel === "chat"} onClose={() => openPanel(null)} title="FRESIQ Assistant">
        <ChatBox
          intro="Tell me what you need — a recipe, a budget, or a shopping list — and I’ll build your cart from your nearest store."
          suggestions={["Ingredients for paneer butter masala for 4", "Healthy breakfast under ₹300", "Party snacks and drinks for 10", "What's in my cart?"]}
          send={send}
        />
      </Sheet>
    </>
  );
}
