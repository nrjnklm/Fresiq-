"use client";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    const saved = localStorage.getItem("fresiq-theme");
    const dark =
      saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches);
    if (dark) html.classList.add("dark");
    else html.classList.remove("dark");
    setIsDark(dark);
  }, []);

  function toggle() {
    const html = document.documentElement;
    const next = !html.classList.contains("dark");
    if (next) html.classList.add("dark");
    else html.classList.remove("dark");
    localStorage.setItem("fresiq-theme", next ? "dark" : "light");
    setIsDark(next);
  }

  return (
    <button
      id="theme-toggle"
      type="button"
      onClick={toggle}
      className="rounded-md border border-border px-3 py-1.5 text-xs font-medium text-text-muted hover:bg-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      {isDark ? "Light mode" : "Dark mode"}
    </button>
  );
}
