"use client";

import { useCallback, useEffect, useRef, useState, ViewTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// On narrow phones the tabs don't all fit: the row scrolls sideways, fades at
// the edge that has more tabs behind it, and keeps the current tab in view.
export function DashNav({ items, className = "" }: { items: { href: string; label: string }[]; className?: string }) {
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);
  const [more, setMore] = useState({ left: false, right: false });

  const measure = useCallback(() => {
    const el = nav.current;
    if (!el) return;
    setMore({ left: el.scrollLeft > 2, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
  }, []);

  useEffect(() => {
    const el = nav.current;
    if (!el) return;
    el.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pathname, measure]);

  const fade = more.left && more.right ? "linear-gradient(90deg, transparent, #000 28px, #000 calc(100% - 28px), transparent)"
    : more.right ? "linear-gradient(90deg, #000 calc(100% - 36px), transparent)"
    : more.left ? "linear-gradient(90deg, transparent, #000 36px)"
    : undefined;

  return (
    <nav
      ref={nav}
      onScroll={measure}
      style={fade ? { maskImage: fade, WebkitMaskImage: fade } : undefined}
      className={`flex gap-1 overflow-x-auto [scrollbar-width:none] -mx-1 px-1 ${className}`}
    >
      {items.map((item) => {
        const active = item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`relative isolate whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors duration-300 ${
              active ? "text-bg" : "text-muted hover:text-ink hover:bg-surface-2"
            }`}
          >
            {/* The active pill is one shared element, so it glides to the new tab */}
            {active && (
              <ViewTransition name="nav-active">
                <span aria-hidden className="pointer-events-none absolute inset-0 -z-10 rounded-full bg-ink" />
              </ViewTransition>
            )}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
