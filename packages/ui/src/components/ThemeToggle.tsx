"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { THEME_STORAGE_KEY } from "../theme-script";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [mounted, setMounted] = React.useState(false);
  const [isDark, setIsDark] = React.useState(false);

  React.useEffect(() => {
    const current = document.documentElement.dataset.theme === "dark";
    setIsDark(current);
    setMounted(true);

    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY && (e.newValue === "dark" || e.newValue === "light")) {
        document.documentElement.dataset.theme = e.newValue;
        setIsDark(e.newValue === "dark");
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function toggleTheme() {
    const next = isDark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    setIsDark(next === "dark");
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage quota or private-mode restrictions
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={mounted ? (isDark ? "Switch to light mode" : "Switch to dark mode") : "Toggle color theme"}
      aria-pressed={mounted ? isDark : undefined}
      title={mounted ? (isDark ? "Switch to light mode" : "Switch to dark mode") : "Toggle color theme"}
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D8DCE6] bg-white text-[#0A2463] hover:bg-[#EEF2F8] transition-colors cursor-pointer ${className}`}
    >
      {mounted && isDark ? (
        <Sun className="h-4 w-4 text-[#E6C77A]" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
