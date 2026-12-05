"use client";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("fresiq-theme") === "dark";
  });

  useEffect(() => {
    const html = document.documentElement;
    if (isDark) html.classList.add("dark");
    else html.classList.remove("dark");
  }, [isDark]);

  function toggle() {
    const next = !isDark;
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
