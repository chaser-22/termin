"use client";

import { ViewTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Clock, LayoutGrid, Settings, Tag, Users } from "lucide-react";

const ICONS = { calendar: CalendarDays, services: Tag, team: Users, hours: Clock, resources: LayoutGrid, settings: Settings };
export type NavItem = { href: string; label: string; icon: keyof typeof ICONS };

/** side: the desktop sidebar list. bottom: the phone tab bar, fixed to the bottom edge. */
export function DashNav({ items, variant, className = "" }: { items: NavItem[]; variant: "side" | "bottom"; className?: string }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href));

  if (variant === "bottom")
    return (
      <nav className="dash-tabs fixed inset-x-0 bottom-0 z-30 border-t glass-bar pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-4">
          {items.map((item) => {
            const Icon = ICONS[item.icon];
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 pt-2.5 pb-2 text-[11px] font-semibold transition-colors ${active ? "text-accent" : "text-muted hover:text-ink"}`}
              >
                <span className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${active ? "bg-accent-soft" : ""}`}>
                  <Icon className="size-[19px]" strokeWidth={active ? 2.3 : 1.9} />
                </span>
                <span className="max-w-full truncate px-1">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    );

  return (
    <nav className={`flex flex-col gap-1 ${className}`}>
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`relative isolate flex h-10 items-center gap-3 rounded-xl px-3 text-[14.5px] font-semibold transition-colors duration-200 ${active ? "text-ink" : "text-muted hover:bg-surface-2/70 hover:text-ink"}`}
          >
            {/* The active background is one shared element, so it glides to the new item */}
            {active && (
              <ViewTransition name="nav-active">
                <span aria-hidden className="pointer-events-none absolute inset-0 -z-10 rounded-xl bg-surface shadow-[0_1px_0_rgb(255_255_255/0.05)_inset,0_0_0_1px_var(--line)]" />
              </ViewTransition>
            )}
            <Icon className={`size-[18px] ${active ? "text-accent" : ""}`} strokeWidth={active ? 2.2 : 1.9} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
