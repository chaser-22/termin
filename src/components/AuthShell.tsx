import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import type { Dict, Locale } from "@/i18n/dict";
import { HtmlLang } from "./HtmlLang";
import { LanguageSwitch } from "./LanguageSwitch";

// A fixed, varied week: [day, start in hours from 08:00, length in half-hours, delay in s]
const BLOCKS: [number, number, number, number][] = [
  [0, 0, 2, 0], [0, 3, 3, 2.4], [0, 7, 2, 5.1], [1, 1, 3, 1.2], [1, 5, 2, 3.6], [1, 8, 3, 6.3],
  [2, 0, 3, 0.6], [2, 4, 2, 4.2], [2, 7, 2, 2.1], [3, 2, 2, 3], [3, 5, 3, 0.3], [3, 9, 2, 5.7],
  [4, 1, 2, 4.8], [4, 4, 3, 1.8], [4, 8, 2, 3.3],
];
const ROW = 64;

/** Sign-in pages: a whole week fills the screen and bookings keep landing in it,
 *  with the form on a frosted card in the middle. */
export function AuthShell({ locale, t, title, bare, children }: { locale: Locale; t: Dict; title: string; bare?: boolean; children: ReactNode }) {
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      <HtmlLang locale={locale} title={`${title} · Termin`} />
      <Week days={t.home.demoDays} />
      <div aria-hidden className="auth-veil absolute inset-0" />
      <div className="relative z-10 flex items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" className="display text-[24px] tracking-[-0.04em]">{t.appName}</Link>
        <LanguageSwitch current={locale} />
      </div>
      <div className="relative z-10 flex flex-1 items-center justify-center px-4 py-8">
        {/* bare: the page draws its own card */}
        <div className={`w-full max-w-[420px] ${bare ? "" : "auth-card rounded-[30px] p-7 sm:p-9"}`}>{children}</div>
      </div>
      <p className="relative z-10 pb-5 text-center text-[13px] text-muted">
        © 2026 {t.appName} ·{" "}
        <Link href="/privacy" className="link-draw hover:text-ink">{t.book.privacy}</Link>
      </p>
    </div>
  );
}

function Week({ days }: { days: string[] }) {
  return (
    <div aria-hidden className="absolute inset-0 grid grid-cols-[44px_repeat(5,minmax(0,1fr))] gap-1.5 px-2 pt-24 sm:grid-cols-[56px_repeat(5,minmax(0,1fr))] sm:gap-2 sm:px-4">
      <div>
        {Array.from({ length: 12 }).map((_, h) => (
          <div key={h} className="pr-1 text-right text-[11px] tabular-nums text-muted/70" style={{ height: ROW }}>
            {String(8 + h).padStart(2, "0")}:00
          </div>
        ))}
      </div>
      {days.map((day, d) => (
        <div key={day} className="auth-col relative rounded-2xl">
          <p className="absolute -top-7 left-2 text-[12px] font-bold uppercase tracking-[0.14em] text-muted/80">{day}</p>
          {BLOCKS.filter(([bd]) => bd === d).map(([, start, len, delay], k) => (
            <span
              key={k}
              className="auth-block absolute inset-x-1 rounded-xl sm:inset-x-1.5"
              style={{ top: start * ROW + 6, height: len * (ROW / 2) - 6, animationDelay: `${delay}s` } as CSSProperties}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
