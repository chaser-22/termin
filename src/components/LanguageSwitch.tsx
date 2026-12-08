"use client";

import { useTransition, ViewTransition } from "react";
import { setLanguage } from "@/app/actions";
import type { Locale } from "@/i18n/dict";
import { HtmlLang } from "./HtmlLang";
import { ThemeSwitch } from "./ThemeSwitch";

const LABELS: Record<Locale, string> = { me: "MNE", en: "EN" };

/** large: a roomier version on desktop (the homepage header); phones stay compact.
 *  theme={false} leaves out the light/dark switch, which otherwise sits left of the languages.
 *  id: needed when a page renders two (the dashboard's sidebar and phone bar), so their sliding highlights stay apart */
export function LanguageSwitch({ current, large, theme = true, id = "" }: { current: Locale; large?: boolean; theme?: boolean; id?: string }) {
  const [pending, start] = useTransition();
  return (
    <div className={`flex items-center gap-2 ${large ? "lg:gap-2.5" : ""}`}>
      <HtmlLang locale={current} />
      {theme && <ThemeSwitch large={large} />}
      <div
        className={`inline-flex rounded-lg border border-line bg-surface p-0.5 text-xs font-medium ${large ? "lg:h-10 lg:rounded-xl lg:p-1 lg:text-[13.5px]" : ""}`}
        aria-busy={pending}
      >
        {(Object.keys(LABELS) as Locale[]).map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => start(() => setLanguage(l))}
            className={`relative isolate rounded-md px-2.5 py-1 transition-[color,scale] duration-300 active:scale-95 cursor-pointer ${large ? "lg:rounded-lg lg:px-3.5 lg:py-0" : ""} ${
              l === current ? "text-bg" : "text-muted hover:text-ink"
            }`}
            aria-pressed={l === current}
          >
            {l === current && (
              <ViewTransition name={`lang-active${id}`}>
                <span
                  aria-hidden
                  className={`absolute inset-0 -z-10 rounded-md bg-ink ${large ? "lg:rounded-lg" : ""}`}
                />
              </ViewTransition>
            )}
            {LABELS[l]}
          </button>
        ))}
      </div>
    </div>
  );
}
