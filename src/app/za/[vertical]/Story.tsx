// The industry page: a phone and a laptop the visitor can try, what reaches the owner,
// the client and the counter, three steps, their questions.
// Content comes from src/lib/industryPages.ts; everything on it must be a real feature.
import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Check, Mail } from "lucide-react";
import type { Dict, Locale } from "@/i18n/dict";
import type { Vertical } from "@/lib/verticals";
import { PAGE_TEXT, type IndustryPage } from "@/lib/industryPages";
import { PERIOD_NAMES, PLANS } from "@/lib/plans";
import { FaqItem } from "../../FaqItem";
import { FEATURES } from "../../features";
import { HOME_MORE } from "../../homeEnd";
import { MakePageLink } from "../../HomeMore";
import { LiveDemo } from "./LiveDemo";

type Props = { v: Vertical; page: IndustryPage; locale: Locale; t: Dict; qr: { src: string; example: string | null } };

const h2 = "display text-center text-[28px] sm:text-[40px] leading-tight tracking-[-0.025em] text-balance reveal";

// Trades billed at another price than the homepage's studio and solo, so their
// own page says so before they write (the same default the admin picks)
const PLAN_OF: Record<string, "klinika" | "sezona"> = { stomatolozi: "klinika", tereni: "sezona", iznajmljivanje: "sezona" };

function priceLine(slug: string, locale: Locale) {
  const key = PLAN_OF[slug];
  if (!key) return null;
  const { name, prices } = PLANS[key];
  return prices.season !== undefined
    ? `${name[locale]}: ${prices.season / 100}\u00a0€`
    : `${name[locale]}: ${prices.year! / 100}\u00a0€ ${PERIOD_NAMES.year[locale]}`;
}

/** "1 h 30 min" → 90 */
const minutesOf = (meta: string) => Number(/(\d+) h/.exec(meta)?.[1] ?? 0) * 60 + Number(/(\d+) min/.exec(meta)?.[1] ?? 0);

export function Story({ v, page, locale, t, qr }: Props) {
  const h = t.home;
  const m = HOME_MORE[locale];
  const L = (x: Record<Locale, string>) => x[locale];
  const bookings = page.day.bookings.map((b) => ({ col: b.col, start: b.start, min: b.min, client: b.client, places: b.places, service: L(b.service) }));
  const n = page.notice;
  // another booking from the same day, for the second email
  const other = bookings.find((b) => b.client && b.start !== n.time) ?? bookings[0];
  const reminder = FEATURES[locale].items.find((x) => x.kind === "reminder")!;
  const share = FEATURES[locale].items.find((x) => x.kind === "qr")!;
  const price = priceLine(v.slug, locale);

  return (
    <>
      {/* 1. The promise, then try it: the client's phone and the owner's laptop */}
      <section className="mx-auto w-full max-w-[1280px] px-3 pt-4 pb-16 sm:px-5 sm:pt-8 sm:pb-24">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 text-center animate-rise">
          <p className="eyebrow text-accent">{L(v.tile.title)}</p>
          <h1 className="display text-[34px] min-[400px]:text-[40px] sm:text-[62px] leading-[1.04] tracking-[-0.035em] text-balance break-words">{L(page.hero.title)}</h1>
          <p className="max-w-2xl text-[19px] sm:text-[23px] leading-snug text-muted text-balance">{L(PAGE_TEXT.sub)}</p>
          <MakePageLink locale={locale} className="cta-coral btn-primary mt-1 h-14 px-10 text-[18px]">
            <ArrowRight className="size-4" />
          </MakePageLink>
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-[16px] text-muted">
            {m.trust.map((x) => (
              <li key={x} className="flex items-center gap-1.5">
                <Check className="size-4 text-accent" /> {x}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative mt-10 sm:mt-14 animate-rise [animation-delay:160ms]">
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-10 mx-auto h-[70%] max-w-3xl rounded-full opacity-30 blur-3xl" style={{ background: "radial-gradient(closest-side, var(--accent), transparent)" }} />
          <div className="relative">
            <LiveDemo
              business={{ name: v.mock.name, initial: v.mock.initial }}
              cols={page.day.cols[locale]}
              bookings={bookings}
              // a whole-day rental would not fit any free time on the example day
              services={v.mock.items.map((i) => ({ name: L(i.name), min: minutesOf(i.meta), meta: i.meta, price: i.price })).filter((s) => s.min <= 240)}
              classes={v.mock.mode === "class"}
              labels={{
                seen: L(page.hero.seen),
                yourView: L(PAGE_TEXT.yourView),
                calendar: L(PAGE_TEXT.calendar),
                today: t.common.today,
                hint: L(PAGE_TEXT.tryHint),
                done: L(PAGE_TEXT.tryDone),
                you: L(PAGE_TEXT.you),
                example: L(PAGE_TEXT.example),
                chooseService: t.book.chooseService,
                chooseTime: t.book.chooseTime,
                placesLeft: t.book.placesLeft,
                lastPlace: t.book.lastPlace,
                seeYou: t.booking.seeYou,
                confirmed: t.booking.confirmedTitle,
                again: L(PAGE_TEXT.again),
                email: "Email · Termin",
                newBooking: t.notify.newBooking,
                free: FEATURES[locale].mini.free,
              }}
            />
          </div>
        </div>
      </section>

      {/* 2. What reaches the owner, the client and the counter, one big picture each */}
      <section className="w-full bg-[color-mix(in_srgb,var(--ink)_4%,transparent)] py-16 sm:py-24">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-20 px-4 sm:gap-28 sm:px-5">
          <h2 className={`${h2} -mb-6 sm:-mb-10 sm:text-[52px]`}>{L(PAGE_TEXT.getTitle)}</h2>

          <Piece over={L(PAGE_TEXT.forYou)} title={L(PAGE_TEXT.pocketTitle)} body={L(PAGE_TEXT.pocketBody)}>
            {/* a locked phone with the owner's emails on it */}
            <div aria-hidden className="mt-auto w-[350px] max-w-full rounded-t-[56px] bg-[#0c0d0d] px-2.5 pt-2.5 ring-1 ring-white/15">
              <div
                className="flex h-[410px] flex-col gap-3 overflow-hidden rounded-t-[47px] px-3.5 pt-9 text-white"
                style={{ background: "linear-gradient(160deg, color-mix(in srgb, var(--accent) 55%, #10151a), #10151a 75%)" }}
              >
                <span className="display mb-2 text-center text-[80px] leading-none tabular-nums">22:40</span>
                <Push title={t.notify.newBooking} body={`${n.time} · ${n.client || L(n.service)}`} />
                <Push title={t.notify.clientCancelled} body={`${other.start} · ${other.client || other.service}`} />
              </div>
            </div>
          </Piece>

          <Piece over={L(page.hero.forThem)} title={reminder.title} body={reminder.body} flip>
            <div aria-hidden className="my-auto w-[430px] max-w-[calc(100%-1.5rem)] rotate-[-3deg] rounded-3xl border border-line/60 bg-surface p-6 text-left shadow-lift sm:p-8">
              <span className="flex items-center gap-2 text-[15px] text-muted">
                <Mail className="size-5 text-accent" /> {v.mock.name}
              </span>
              <span className="display mt-4 block text-[26px] leading-tight sm:text-[30px]">
                {t.notify.reminder} · {t.common.tomorrow} {n.time}
              </span>
              <span className="mt-2 block text-[18px] text-muted">{L(n.service)}</span>
              <span className="mt-6 inline-flex rounded-full border-2 border-line px-6 py-2.5 text-[17px] font-semibold">{FEATURES[locale].mini.cancel}</span>
            </div>
          </Piece>

          <Piece over={share.title} title={L(PAGE_TEXT.scanTitle)} body={share.body}>
            {/* a card for the counter, with a real code */}
            <div className="my-auto flex w-[310px] max-w-[calc(100%-1rem)] rotate-[3deg] flex-col items-center gap-4 rounded-3xl bg-white p-6 text-center text-[#15201c] shadow-lift">
              <span className="display text-[24px] leading-tight">{v.mock.name}</span>
              {/* eslint-disable-next-line @next/next/no-img-element -- a generated QR code, not a photo */}
              <img src={qr.src} alt={L(PAGE_TEXT.scanTitle)} width={240} height={240} className="aspect-square w-full max-w-[240px]" />
              <span className="text-[18px] font-bold">{FEATURES[locale].mini.book}</span>
            </div>
          </Piece>

          {qr.example && (
            <p className="-mt-10 text-center">
              <a href={qr.example} target="_blank" rel="noreferrer" className="btn-secondary h-14 px-8 text-[17px]">
                {L(PAGE_TEXT.openExample)} <ArrowUpRight className="size-5" />
              </a>
            </p>
          )}
        </div>
      </section>

      {/* 3. How to start */}
      <section className="mx-auto w-full max-w-5xl px-5 pt-16 sm:pt-20">
        <h2 className={h2}>{h.stepsTitle}</h2>
        <ol className="mt-10 grid gap-10 sm:grid-cols-3">
          {m.steps.map((s, i) => (
            <li key={s.title} className="flex flex-col gap-2.5 reveal">
              <span className="grid size-14 place-items-center rounded-full bg-accent text-[22px] font-bold text-accent-ink">{i + 1}</span>
              <h3 className="text-[22px] font-semibold">{s.title}</h3>
              <p className="text-[18px] leading-relaxed text-muted">{s.body}</p>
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
        <h2 className="display text-[28px] sm:text-[40px] leading-tight tracking-[-0.025em] text-balance">{m.endTitle}</h2>
        {price && <p className="text-[20px] font-semibold tabular-nums">{price}</p>}
        <MakePageLink locale={locale} className="cta-coral btn-primary h-13 px-8 text-base">
          <ArrowRight className="size-4" />
        </MakePageLink>
        <p className="text-sm text-muted">{h.noCommit}</p>
      </section>
    </>
  );
}

/** One of the things they get: a big picture beside what it is */
function Piece({ over, title, body, flip, children }: { over: string; title: string; body: string; flip?: boolean; children: ReactNode }) {
  return (
    <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16 reveal">
      <div className={`card flex h-[470px] min-w-0 flex-col items-center overflow-hidden pt-5 ${flip ? "lg:order-2" : ""}`}>{children}</div>
      <div className="flex min-w-0 flex-col gap-3 text-center lg:text-left">
        <span className="eyebrow text-[14px] text-accent">{over}</span>
        <h3 className="display text-[30px] leading-tight tracking-[-0.025em] text-balance sm:text-[42px]">{title}</h3>
        <p className="text-[19px] leading-relaxed text-muted sm:text-[22px]">{body}</p>
      </div>
    </div>
  );
}

/** A notification on the locked phone */
function Push({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-3xl bg-white/15 px-4 py-3 text-left backdrop-blur">
      <span className="flex items-center gap-2 text-[14px] text-white/75">
        <Mail className="size-4" /> Email · Termin
      </span>
      <span className="block text-[18px] font-bold leading-tight">{title}</span>
      <span className="block truncate text-[16px] text-white/85">{body}</span>
    </div>
  );
}
