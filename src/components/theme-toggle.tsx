"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "ea-theme";
const EVENT = "ea:theme-change";

type Theme = "light" | "dark";

function readTheme(): Theme {
  const attr = document.documentElement.getAttribute("data-theme");
  return attr === "dark" ? "dark" : "light";
}

function subscribe(notify: () => void) {
  window.addEventListener(EVENT, notify);
  return () => window.removeEventListener(EVENT, notify);
}

function applyTheme(next: Theme) {
  document.documentElement.setAttribute("data-theme", next);
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // ignore (private mode, etc.)
  }
  window.dispatchEvent(new Event(EVENT));
}

export function ThemeToggle({ className }: { className?: string }) {
  const theme = useSyncExternalStore<Theme>(
    subscribe,
    readTheme,
    () => "light",
  );

  const toggle = () => applyTheme(theme === "light" ? "dark" : "light");

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)]",
        "text-muted-foreground hover:bg-muted hover:text-foreground",
        "transition-[background,color] duration-200 ease-[var(--ease)]",
        className,
      )}
    >
      {theme === "light" ? (
        <Sun size={16} aria-hidden />
      ) : (
        <Moon size={16} aria-hidden />
      )}
    </button>
  );
}

/**
 * Inline script that sets `data-theme` before React hydrates, so we never
 * flash the wrong palette. Rendered once in <head> by the root layout.
 */
export function ThemeScript() {
  const code = `(()=>{try{const k=${JSON.stringify(STORAGE_KEY)};const stored=localStorage.getItem(k);const t=stored==='dark'||stored==='light'?stored:'light';document.documentElement.setAttribute('data-theme',t);}catch{document.documentElement.setAttribute('data-theme','light');}})();`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
