// The long industry page. The homepage already shows one booking as an animation, so
// this page goes deeper instead of repeating it: their messy day today, then one whole
// working day with Termin on real screens, a booking page to try, their own questions.
// Content comes from src/lib/industryPages.ts; everything on it must be a real feature.
import type { ReactNode } from "react";
import { ArrowDown, ArrowRight, Check, Clock, Mail } from "lucide-react";
import type { Dict, Locale } from "@/i18n/dict";
import type { Vertical } from "@/lib/verticals";
import { PAGE_TEXT, type IndustryPage } from "@/lib/industryPages";
import { VerticalIcon } from "@/components/VerticalIcon";
import { FaqItem } from "../../FaqItem";
import { HOME_MORE } from "../../homeEnd";
import { MakePageLink } from "../../HomeMore";
import { DayWalkthrough } from "./DayWalkthrough";

type Props = { v: Vertical; page: IndustryPage; locale: Locale; t: Dict; steps: { title: string; body: string }[]; tryPhone: ReactNode };

const h2 = "display text-center text-[28px] sm:text-[40px] leading-tight tracking-[-0.025em] text-balance reveal";

export function Story({ v, page, locale, t, steps, tryPhone }: Props) {
  const h = t.home;
  const L = (x: Record<Locale, string>) => x[locale];

  return (
    <>
      {/* 1. Is this for me? */}
      <section className="relative mx-auto w-full max-w-4xl px-5 pt-6 sm:pt-12 text-center">
        <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 size-[640px] max-w-[100vw] rounded-full opacity-20 blur-3xl" style={{ background: "radial-gradient(circle, var(--accent), transparent 65%)" }} />
        <p className="relative inline-flex items-center gap-2 eyebrow text-accent animate-rise">
          <span className="grid place-items-center size-7 rounded-[10px] bg-accent text-accent-ink">
            <VerticalIcon icon={v.icon} className="size-4" strokeWidth={2} />
          </span>
          {L(v.tile.title)}
        </p>
        <h1 className="relative display mt-4 text-[34px] sm:text-[58px] leading-[1.04] tracking-[-0.035em] text-balance animate-rise [animation-delay:60ms]">{L(v.headline)}</h1>
        <p className="relative mx-auto mt-4 max-w-2xl text-[17px] sm:text-[20px] leading-snug text-muted text-balance animate-rise [animation-delay:120ms]">{L(v.sub)}</p>
        <div className="relative mt-7 flex flex-col sm:flex-row items-center justify-center gap-3 animate-rise [animation-delay:180ms]">
          <MakePageLink locale={locale} className="btn-primary h-13 px-8 text-base">
            <ArrowRight className="size-4" />
          </MakePageLink>
          <a href="#dan" className="btn-secondary h-13 px-7 text-base">
            {L(PAGE_TEXT.seeDay)} <ArrowDown className="size-4" />
          </a>
        </div>
        <p className="relative mt-3 text-sm text-muted animate-rise [animation-delay:220ms]">{h.noCommit}</p>
      </section>

      {/* 2. Their day today, and the same booking with Termin */}
      <section className="mx-auto mt-16 w-full max-w-5xl px-5 animate-rise [animation-delay:280ms]">
        <h2 className={h2}>{L(PAGE_TEXT.todayTitle)}</h2>
        <p className="mt-2 text-center text-[16px] sm:text-[18px] text-muted reveal">{L(PAGE_TEXT.todaySub)}</p>
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <Chat page={page} locale={locale} />
          <Calm page={page} locale={locale} />
        </div>
      </section>

      {/* 3. One whole working day with Termin, on real screens */}
      <section id="dan" className="mx-auto mt-20 w-full max-w-[1600px] scroll-mt-6 px-5 lg:px-10">
        <h2 className={h2}>{L(page.day.title)}</h2>
        <p className="mt-2 text-center text-[16px] sm:text-[18px] text-muted reveal">{L(page.day.sub)}</p>
        <DayWalkthrough
          day={page.day}
          locale={locale}
          business={{ name: v.mock.name, initial: v.mock.initial }}
          labels={{
            online: t.dash.online,
            phone: t.dash.phoneBooking,
            walkIn: t.dash.walkIn,
            newBooking: t.dash.newBooking,
            service: t.dash.service,
            time: t.dash.time,
            save: t.common.save,
            today: t.common.today,
            tomorrow: t.common.tomorrow,
            booked: h.booked,
            clientCancelled: t.notify.clientCancelled,
            reminder: t.notify.reminder,
            reminderBody: t.notify.reminderBody,
            reminderCancel: t.notify.reminderCancel,
            bookings: t.dash.bookingsToday,
            free: L(PAGE_TEXT.free),
            now: L(PAGE_TEXT.now),
          }}
        />
      </section>

      {/* 4. A real booking page to try */}
      <section className="mx-auto mt-20 grid w-full max-w-5xl grid-cols-[minmax(0,1fr)] items-center gap-8 px-5 lg:grid-cols-[1fr_auto] lg:gap-14">
        <div className="text-center lg:text-left reveal">
          <h2 className="display text-[28px] sm:text-[40px] leading-tight tracking-[-0.025em]">{L(PAGE_TEXT.tryTitle)}</h2>
          <p className="mx-auto mt-3 max-w-md text-[16px] sm:text-[17px] leading-relaxed text-muted lg:mx-0">{L(PAGE_TEXT.trySub)}</p>
        </div>
        <div className="flex justify-center reveal">{tryPhone}</div>
      </section>

      {/* 5. Their questions */}
      <section className="mx-auto mt-20 w-full max-w-3xl px-5">
        <h2 className={h2}>{L(PAGE_TEXT.faqTitle)}</h2>
        <div className="mt-8 flex flex-col gap-2.5">
          {page.faq.map((f) => (
            <FaqItem key={f.q.en} question={L(f.q)} className="reveal">
              {L(f.a)}
            </FaqItem>
          ))}
        </div>
      </section>

      {/* 6. Start: the three steps in one line, the homepage explains them in full */}
      <section className="card reveal relative mx-auto mt-20 mb-14 w-[calc(100%-2.5rem)] max-w-5xl overflow-hidden px-6 py-12 text-center sm:py-16">
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-25" style={{ background: "radial-gradient(60% 80% at 50% 0%, var(--accent), transparent 70%)" }} />
        <h2 className="relative display text-[28px] sm:text-[40px] leading-tight tracking-[-0.025em] text-balance">{HOME_MORE[locale].endTitle}</h2>
        <ol className="relative mx-auto mt-5 flex max-w-3xl flex-col items-center justify-center gap-x-5 gap-y-2 text-[14.5px] text-muted sm:flex-row sm:flex-wrap">
          {steps.map((s, i) => (
            <li key={s.title} className="flex items-center gap-2">
              <span className="grid shrink-0 place-items-center size-6 rounded-full bg-accent text-[12px] font-bold text-accent-ink">{i + 1}</span>
              {s.title}
            </li>
          ))}
        </ol>
        <MakePageLink locale={locale} className="btn-primary relative mt-7 h-13 px-8 text-base">
          <ArrowRight className="size-4" />
        </MakePageLink>
        <p className="relative mt-3 text-sm text-muted">{h.noCommit}</p>
      </section>
    </>
  );
}

/** Today: the back-and-forth in a messaging app, replies hours apart because they were working */
function Chat({ page, locale }: { page: IndustryPage; locale: Locale }) {
  const client = page.notice.client;
  return (
    <div className="card flex flex-col p-4 sm:p-6 reveal">
      <div className="flex items-center gap-3 border-b border-line/50 pb-3">
        <span className="grid place-items-center size-10 rounded-full bg-[#7360f2] text-white font-semibold">{client[0]}</span>
        <span className="leading-tight">
          <span className="block font-semibold">{client}</span>
          <span className="block text-[12.5px] text-muted">{page.chatApp ?? "Viber"}</span>
        </span>
      </div>
      <ul className="mt-4 flex flex-1 flex-col gap-2">
        {page.chat.map((m, i) => (
          <li key={i} className={`flex ${m.from === "you" ? "justify-end" : "justify-start"}`}>
            <span
              className={`max-w-[80%] rounded-[18px] px-3.5 py-2 text-[14.5px] leading-snug ${
                m.from === "you" ? "rounded-br-md bg-[#7360f2] text-white" : "rounded-bl-md border border-line/60 bg-surface"
              }`}
            >
              {m.text[locale]}
              <span className={`ml-2 align-bottom text-[10.5px] tabular-nums ${m.from === "you" ? "text-white/70" : "text-muted"}`}>{m.time}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex items-center gap-2 rounded-2xl bg-[color-mix(in_srgb,#e5484d_12%,transparent)] px-3.5 py-2.5 text-[14px] font-medium text-[#e5484d]">
        <Clock className="size-4 shrink-0" /> {page.chatCost[locale]}
      </p>
    </div>
  );
}

/** The same booking with Termin: one email, and it's already in the calendar */
function Calm({ page, locale }: { page: IndustryPage; locale: Locale }) {
  const n = page.notice;
  return (
    <div className="card relative flex flex-col overflow-hidden p-4 sm:p-6 reveal">
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-15" style={{ background: "radial-gradient(70% 60% at 100% 0%, var(--accent), transparent 70%)" }} />
      <h3 className="relative text-[18px] sm:text-[20px] font-semibold">{PAGE_TEXT.withTermin[locale]}</h3>
      <div className="relative mt-4 flex items-start gap-3 rounded-2xl border border-line/60 bg-surface p-3.5 shadow-soft">
        <span className="grid shrink-0 place-items-center size-10 rounded-xl bg-accent text-accent-ink">
          <Mail className="size-5" />
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block text-[12px] text-muted">Email · Termin · {PAGE_TEXT.now[locale]}</span>
          <span className="mt-1 block font-semibold">{PAGE_TEXT.newBooking[locale]}</span>
          <span className="mt-0.5 block text-[14px] text-muted">
            {n.time} · {n.client} · {n.service[locale]} · {page.day.cols[locale][n.col]}
          </span>
        </span>
      </div>
      <ul className="relative mt-5 flex flex-col gap-3">
        {page.calm.map((c) => (
          <li key={c.en} className="flex items-start gap-3 text-[15px] sm:text-[16px] leading-snug">
            <span className="mt-0.5 grid shrink-0 place-items-center size-6 rounded-full bg-accent text-accent-ink">
              <Check className="size-3.5" strokeWidth={3} />
            </span>
            {c[locale]}
          </li>
        ))}
      </ul>
    </div>
  );
}
