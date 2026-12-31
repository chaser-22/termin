// The industry page, kept calm so an owner sees at a glance what they get: the headline
// beside their clients' page, the calendar and messages, three steps, their questions.
// Content comes from src/lib/industryPages.ts; everything on it must be a real feature.
import { ArrowRight, Check } from "lucide-react";
import type { Dict, Locale } from "@/i18n/dict";
import type { Vertical } from "@/lib/verticals";
import { PAGE_TEXT, type DayBooking, type IndustryPage } from "@/lib/industryPages";
import { FaqItem } from "../../FaqItem";
import { HOME_MORE } from "../../homeEnd";
import { MakePageLink } from "../../HomeMore";

type Props = { v: Vertical; page: IndustryPage; locale: Locale; t: Dict };

const h2 = "display text-center text-[28px] sm:text-[36px] leading-tight tracking-[-0.025em] text-balance reveal";

export function Story({ v, page, locale, t }: Props) {
  const h = t.home;
  const m = HOME_MORE[locale];
  const L = (x: Record<Locale, string>) => x[locale];
  const n = page.notice;

  return (
    <>
      {/* 1. The promise, and the page their clients get */}
      <section className="mx-auto flex w-full max-w-5xl flex-col items-center gap-12 px-5 pt-6 pb-16 sm:pt-10 lg:flex-row lg:justify-between lg:gap-14 lg:pb-20">
        <div className="flex min-w-0 max-w-xl flex-col items-start gap-5 animate-rise">
          <p className="eyebrow text-accent">{L(v.tile.title)}</p>
          <h1 className="display text-[34px] min-[400px]:text-[40px] sm:text-[58px] leading-[1.05] tracking-[-0.03em] text-balance break-words">{L(page.hero.title)}</h1>
          <p className="max-w-md text-[17px] sm:text-[19px] leading-relaxed text-muted">{L(PAGE_TEXT.sub)}</p>
          <MakePageLink locale={locale} className="cta-coral btn-primary h-13 px-8 text-base">
            <ArrowRight className="size-4" />
          </MakePageLink>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            {m.trust.map((x) => (
              <li key={x} className="flex items-center gap-1.5">
                <Check className="size-4 text-accent" /> {x}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex w-full max-w-[300px] shrink-0 flex-col items-center gap-3 animate-rise [animation-delay:120ms]">
          <p className="text-sm font-bold text-muted">{L(page.hero.seen)}</p>
          <ClientPage v={v} locale={locale} t={t} />
        </div>
      </section>

      {/* 2. What the owner gets */}
      <section className="w-full bg-[color-mix(in_srgb,var(--ink)_4%,transparent)] py-14 sm:py-20">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-5">
          <h2 className={h2}>{L(PAGE_TEXT.getTitle)}</h2>
          <p className="mb-2 text-center text-[16px] sm:text-[18px] text-muted text-balance reveal">{L(PAGE_TEXT.getSub)}</p>
          <div className="card grid grid-cols-2 gap-2 p-3 sm:gap-4 sm:p-6 reveal">
            {([0, 1] as const).map((col) => (
              <div key={col} className="flex min-w-0 flex-col gap-2">
                <p className="px-1 text-[14px] font-bold">{page.day.cols[locale][col]}</p>
                {page.day.bookings
                  .filter((b) => b.col === col)
                  .map((b) => (
                    <Booking key={b.start} b={b} locale={locale} source={b.source === "online" ? t.dash.online : b.source === "phone" ? t.dash.phoneBooking : t.dash.walkIn} />
                  ))}
              </div>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Note over={L(PAGE_TEXT.forYou)} title={L(PAGE_TEXT.emailTitle)}>
              {n.time} · {n.client} · {L(n.service)}. {L(PAGE_TEXT.emailBody)}
            </Note>
            <Note over={L(page.hero.forThem)} title={L(PAGE_TEXT.reminderTitle)}>
              {L(PAGE_TEXT.reminderBody)}
            </Note>
          </div>
        </div>
      </section>

      {/* 3. How to start */}
      <section className="mx-auto w-full max-w-5xl px-5 pt-16 sm:pt-20">
        <h2 className={h2}>{h.stepsTitle}</h2>
        <ol className="mt-8 grid gap-8 sm:grid-cols-3">
          {m.steps.map((s, i) => (
            <li key={s.title} className="flex flex-col gap-2.5 reveal">
              <span className="grid size-10 place-items-center rounded-full bg-accent font-bold text-accent-ink">{i + 1}</span>
              <h3 className="text-[18px] font-semibold">{s.title}</h3>
              <p className="text-[15px] leading-relaxed text-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* 4. Their questions */}
      <section className="mx-auto w-full max-w-3xl px-5 pt-16 sm:pt-20">
        <h2 className={h2}>{L(PAGE_TEXT.faqTitle)}</h2>
        <div className="mt-8 flex flex-col gap-2.5">
          {page.faq.map((f) => (
            <FaqItem key={f.q.en} question={L(f.q)} className="reveal">
              {L(f.a)}
            </FaqItem>
          ))}
        </div>
      </section>

      {/* 5. One last nudge */}
      <section className="mx-auto flex w-full max-w-3xl flex-col items-center gap-5 px-5 py-16 text-center sm:py-20 reveal">
        <h2 className="display text-[28px] sm:text-[36px] leading-tight tracking-[-0.025em] text-balance">{m.endTitle}</h2>
        <MakePageLink locale={locale} className="cta-coral btn-primary h-13 px-8 text-base">
          <ArrowRight className="size-4" />
        </MakePageLink>
        <p className="text-sm text-muted">{h.noCommit}</p>
      </section>
    </>
  );
}

/** A drawn phone with the business's services, so owners see what clients see */
function ClientPage({ v, locale, t }: { v: Vertical; locale: Locale; t: Dict }) {
  const { mock } = v;
  return (
    <div className="w-full rounded-[46px] bg-gradient-to-b from-[#2b2e2e] to-[#0c0d0d] p-2 shadow-lift ring-1 ring-white/10">
      <div className="flex flex-col gap-2.5 rounded-[38px] bg-bg px-3.5 pt-7 pb-6">
        <div className="flex flex-col items-center gap-1.5 pb-2 text-center">
          <span className="grid size-13 place-items-center rounded-2xl bg-accent text-accent-ink display text-xl">{mock.initial}</span>
          <span className="display text-[20px] leading-tight">{mock.name}</span>
          <span className="text-[12px] text-muted">{PAGE_TEXT.example[locale]}</span>
        </div>
        {mock.items.map((i) => (
          <div key={i.name.en} className="flex items-center justify-between gap-2.5 rounded-2xl border border-line/60 bg-surface p-3.5">
            <span className="min-w-0">
              <span className="block text-[14px] font-semibold leading-snug">{i.name[locale]}</span>
              <span className="block text-[12px] text-muted">{i.meta}</span>
            </span>
            {i.left === undefined ? (
              <span className="shrink-0 text-[14px] font-bold">{i.price}</span>
            ) : (
              <span className="shrink-0 text-right text-[12px] font-semibold text-muted">{i.left === 1 ? t.book.lastPlace : `${i.left} ${t.book.placesLeft}`}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/** One block in the example calendar; a group class shows its places instead of a name */
function Booking({ b, locale, source }: { b: DayBooking; locale: Locale; source: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col rounded-2xl bg-accent-soft px-2.5 py-2 sm:px-3.5 sm:py-2.5 break-words hyphens-auto">
      <span className="text-[12px] tabular-nums text-muted">{b.start}</span>
      <span className="text-[14px] font-bold leading-snug">{b.client || b.service[locale]}</span>
      <span className="text-[13px] leading-snug text-muted">{b.client ? b.service[locale] : b.places}</span>
      <span className="text-[12px] font-semibold text-accent">{source}</span>
    </div>
  );
}

/** What arrives by email: to the owner for a new booking, to the client the day before */
function Note({ over, title, children }: { over: string; title: string; children: React.ReactNode }) {
  return (
    <div className="card flex flex-col gap-2 p-5 sm:p-6 reveal">
      <span className="eyebrow text-accent">{over}</span>
      <h3 className="text-[18px] sm:text-[20px] font-semibold leading-snug">{title}</h3>
      <p className="text-[15px] leading-relaxed text-muted">{children}</p>
    </div>
  );
}
