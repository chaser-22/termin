"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { THEME_KEY } from "@/lib/theme";

const dark = () => {
  const picked = document.documentElement.dataset.theme;
  return picked ? picked === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
};

function subscribe(onChange: () => void) {
  const media = matchMedia("(prefers-color-scheme: dark)");
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  media.addEventListener("change", onChange);
  return () => {
    observer.disconnect();
    media.removeEventListener("change", onChange);
  };
}

/** Sun/moon button: switches between light and dark and remembers the choice. */
export function ThemeSwitch({ large }: { large?: boolean } = {}) {
  const isDark = useSyncExternalStore(subscribe, dark, () => null);
  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next = dark() ? "light" : "dark";
    const root = document.documentElement;
    const apply = () => {
      root.dataset.theme = next;
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {}
    };
    if (!document.startViewTransition || document.visibilityState !== "visible" || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
    // The new look spreads in a circle from the button (styles: data-vt="theme" in globals.css)
    const box = e.currentTarget.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    root.style.setProperty("--vt-x", `${x}px`);
    root.style.setProperty("--vt-y", `${y}px`);
    root.style.setProperty("--vt-r", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
    root.dataset.vt = "theme";
    document.startViewTransition(apply).finished.finally(() => delete root.dataset.vt);
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Light" : "Dark"}
      className={`grid place-items-center size-8 rounded-lg border border-line bg-surface text-muted hover:text-ink transition-[color,scale] active:scale-90 cursor-pointer ${large ? "lg:size-10 lg:rounded-xl" : ""}`}
    >
      {isDark === null ? <span className="size-4" /> : isDark ? <Sun key="sun" className="size-4 animate-spin-in" /> : <Moon key="moon" className="size-4 animate-spin-in" />}
    </button>
  );
}
