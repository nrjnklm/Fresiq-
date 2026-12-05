"use client";
import { useEffect } from "react";
import { useApp } from "./providers";

export function LocationGate({ message = "Tell us where to deliver so we can show what's in stock near you." }: { message?: string }) {
  const { openPanel } = useApp();
  useEffect(() => openPanel("location"), [openPanel]);
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50">
        <span className="text-[16px] font-black text-brand-700">⊕</span>
      </div>
      <h1 className="headline text-2xl lg:text-3xl text-ink">Where should we deliver?</h1>
      <p className="text-sm text-text-muted">{message}</p>
      <button onClick={() => openPanel("location")} className="btn-primary">
        Choose location
      </button>
    </div>
  );
}
