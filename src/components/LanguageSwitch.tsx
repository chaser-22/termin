"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { setLanguage } from "@/app/actions";
import type { Locale } from "@/i18n/dict";
import { LOCALES, LOCALE_INFO } from "@/i18n/locales";
import { HtmlLang } from "./HtmlLang";
import { ThemeSwitch } from "./ThemeSwitch";

/** large: a roomier version on desktop (the homepage header); phones stay compact.
 *  theme={false} leaves out the light/dark switch, which otherwise sits left of the language menu.
 *  id: kept so pages that render two (the dashboard's sidebar and phone bar) can tell them apart */
export function LanguageSwitch({ current, large, theme = true, id = "" }: { current: Locale; large?: boolean; theme?: boolean; id?: string }) {
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  // the switch sits in headers on the right and in the dashboard's bottom left corner,
  // so the menu opens toward wherever there is room
  const [place, setPlace] = useState("left-0 top-full mt-2 origin-top-left");

  function toggle(button: HTMLElement) {
    const r = button.getBoundingClientRect();
    const right = r.left + 364 > window.innerWidth;
    const up = r.bottom + 240 > window.innerHeight && r.top > 240;
    setPlace(
      up
        ? `bottom-full mb-2 ${right ? "right-0 origin-bottom-right" : "left-0 origin-bottom-left"}`
        : `top-full mt-2 ${right ? "right-0 origin-top-right" : "left-0 origin-top-left"}`,
    );
    setOpen((o) => !o);
  }

  // Close on a click elsewhere or Escape
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div className={`flex items-center gap-2 ${large ? "lg:gap-2.5" : ""}`}>
      <HtmlLang locale={current} />
      {theme && <ThemeSwitch large={large} />}
      <div ref={box} className="relative" aria-busy={pending}>
        <button
          type="button"
          id={`lang-button${id}`}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={(e) => toggle(e.currentTarget)}
          className={`inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-[scale,border-color] duration-300 hover:border-ink/30 active:scale-95 cursor-pointer ${large ? "lg:h-10 lg:rounded-xl lg:px-3.5 lg:py-0 lg:text-[13.5px]" : ""}`}
        >
          <Globe aria-hidden className="size-3.5 text-muted" />
          {LOCALE_INFO[current].short}
          <ChevronDown aria-hidden className={`size-3 text-muted transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
        </button>
        {open && (
          <ul
            role="listbox"
            aria-labelledby={`lang-button${id}`}
            className={`absolute ${place} z-50 grid w-[22rem] max-w-[calc(100vw-1.5rem)] grid-cols-3 gap-1.5 rounded-2xl border border-line bg-surface p-2 shadow-lift animate-pop-in max-sm:fixed max-sm:inset-x-3 max-sm:bottom-auto max-sm:top-16 max-sm:w-auto max-sm:max-w-none max-sm:grid-cols-2`}
          >
            {LOCALES.map((l) => (
              <li key={l} role="option" aria-selected={l === current}>
                <button
                  type="button"
                  lang={LOCALE_INFO[l].tag}
                  onClick={() => {
                    setOpen(false);
                    if (l !== current) start(() => setLanguage(l));
                  }}
                  className={`flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border px-2 text-center text-[14px] transition-colors cursor-pointer ${l === current ? "border-[color-mix(in_srgb,var(--accent)_55%,transparent)] bg-accent-soft font-semibold text-accent" : "border-line/70 text-ink hover:border-ink/30 hover:bg-surface-2"}`}
                >
                  {LOCALE_INFO[l].name}
                  {l === current && <Check aria-hidden className="size-3.5 shrink-0" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
