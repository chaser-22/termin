// The industry page: a phone and a laptop the visitor can try, what reaches the owner,
// the client and the counter, three steps, their questions.
// Content comes from src/lib/industryPages.ts; everything on it must be a real feature.
import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Check, Mail } from "lucide-react";
import type { Dict, Locale } from "@/i18n/dict";
import type { Vertical } from "@/lib/verticals";
import { PAGE_TEXT, type IndustryPage } from "@/lib/industryPages";
import { FaqItem } from "../../FaqItem";
import { FEATURES } from "../../features";
import { HOME_MORE } from "../../homeEnd";
import { MakePageLink } from "../../HomeMore";
import { LiveDemo } from "./LiveDemo";

type Props = { v: Vertical; page: IndustryPage; locale: Locale; t: Dict; qr: { src: string; href: string } | null };

const h2 = "display text-center text-[28px] sm:text-[40px] leading-tight tracking-[-0.025em] text-balance reveal";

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

  return (
    <>
      {/* 1. The promise, then try it: the client's phone and the owner's laptop */}
      <section className="mx-auto w-full max-w-5xl px-5 pt-4 pb-16 sm:pt-8 sm:pb-24">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 text-center animate-rise">
          <p className="eyebrow text-accent">{L(v.tile.title)}</p>
          <h1 className="display text-[34px] min-[400px]:text-[40px] sm:text-[62px] leading-[1.04] tracking-[-0.035em] text-balance break-words">{L(page.hero.title)}</h1>
          <p className="max-w-xl text-[17px] sm:text-[19px] leading-relaxed text-muted text-balance">{L(PAGE_TEXT.sub)}</p>
          <MakePageLink locale={locale} className="cta-coral btn-primary mt-1 h-13 px-8 text-base">
            <ArrowRight className="size-4" />
          </MakePageLink>
          <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-muted">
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
              }}
            />
          </div>
        </div>
      </section>

      {/* 2. What reaches the owner, the client and the counter */}
      <section className="w-full bg-[color-mix(in_srgb,var(--ink)_4%,transparent)] py-14 sm:py-20">
        <div className="mx-auto w-full max-w-5xl px-5">
          <h2 className={h2}>{L(PAGE_TEXT.getTitle)}</h2>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            <Piece over={L(PAGE_TEXT.forYou)} title={L(PAGE_TEXT.pocketTitle)}>
              {/* a locked phone with the owner's emails on it */}
              <div aria-hidden className="mt-auto w-[230px] max-w-full rounded-t-[38px] bg-[#0c0d0d] px-2 pt-2 ring-1 ring-white/15">
                <div
                  className="flex h-[232px] flex-col gap-2 overflow-hidden rounded-t-[31px] px-2.5 pt-5 text-white"
                  style={{ background: "linear-gradient(160deg, color-mix(in srgb, var(--accent) 55%, #10151a), #10151a 75%)" }}
                >
                  <span className="display text-center text-[44px] leading-none tabular-nums">22:40</span>
                  <Push title={t.notify.newBooking} body={`${n.time} · ${n.client || L(n.service)}`} />
                  <Push title={t.notify.clientCancelled} body={`${other.start} · ${other.client || other.service}`} />
                </div>
              </div>
            </Piece>

            <Piece over={L(page.hero.forThem)} title={reminder.title} body={reminder.body}>
              <div aria-hidden className="my-auto w-[240px] max-w-full rotate-[-3deg] rounded-2xl border border-line/60 bg-surface p-4 text-left shadow-lift">
                <span className="flex items-center gap-2 text-[11px] text-muted">
                  <Mail className="size-3.5 text-accent" /> {v.mock.name}
                </span>
                <span className="mt-2 block text-[15px] font-bold">
                  {t.notify.reminder} · {t.common.tomorrow} {n.time}
                </span>
                <span className="mt-1 block text-[13px] text-muted">{L(n.service)}</span>
                <span className="mt-3 inline-flex rounded-full border border-line px-3 py-1 text-[12px] font-semibold">{FEATURES[locale].mini.cancel}</span>
              </div>
            </Piece>

            <Piece over={share.title} title={L(PAGE_TEXT.scanTitle)} body={share.body}>
              {/* a card for the counter, with a real code to the example page */}
              <div className="my-auto flex w-[180px] rotate-[3deg] flex-col items-center gap-2 rounded-2xl bg-white p-4 text-center text-[#15201c] shadow-lift">
                <span className="display text-[15px] leading-tight">{v.mock.name}</span>
                {qr ? (
                  // eslint-disable-next-line @next/next/no-img-element -- a generated QR code, not a photo
                  <img src={qr.src} alt={L(PAGE_TEXT.scanTitle)} width={128} height={128} className="size-32" />
                ) : (
                  <span aria-hidden className="size-32 rounded-lg border-4 border-dashed border-[#15201c]/25" />
                )}
                <span className="text-[12px] font-bold">{FEATURES[locale].mini.book}</span>
              </div>
            </Piece>
          </div>
          {qr && (
            <p className="mt-6 text-center">
              <a href={qr.href} target="_blank" rel="noreferrer" className="btn-secondary h-12 px-6">
                {L(PAGE_TEXT.openExample)} <ArrowUpRight className="size-4" />
              </a>
            </p>
          )}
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
        <h2 className="display text-[28px] sm:text-[40px] leading-tight tracking-[-0.025em] text-balance">{m.endTitle}</h2>
        <MakePageLink locale={locale} className="cta-coral btn-primary h-13 px-8 text-base">
          <ArrowRight className="size-4" />
        </MakePageLink>
        <p className="text-sm text-muted">{h.noCommit}</p>
      </section>
    </>
  );
}

/** One of the three things they get: a picture of it, then what it is */
function Piece({ over, title, body, children }: { over: string; title: string; body?: string; children: ReactNode }) {
  return (
    <div className="card flex flex-col overflow-hidden reveal">
      <div className="flex h-[250px] flex-col items-center justify-center px-4 pt-4">
        {children}
      </div>
      <div className="flex flex-col gap-2 border-t border-line/40 p-5 sm:p-6">
        <span className="eyebrow text-accent">{over}</span>
        <h3 className="text-[19px] font-semibold leading-snug">{title}</h3>
        {body && <p className="text-[15px] leading-relaxed text-muted">{body}</p>}
      </div>
    </div>
  );
}

/** A notification on the locked phone */
function Push({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl bg-white/15 px-3 py-2 text-left backdrop-blur">
      <span className="flex items-center gap-1.5 text-[10.5px] text-white/70">
        <Mail className="size-3" /> Email · Termin
      </span>
      <span className="block text-[12.5px] font-bold leading-tight">{title}</span>
      <span className="block truncate text-[12px] text-white/80">{body}</span>
    </div>
  );
}
