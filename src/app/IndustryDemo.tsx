"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Mail } from "lucide-react";
import { VerticalIcon } from "@/components/VerticalIcon";
import type { Vertical } from "@/lib/verticals";

export type DemoSlide = {
  slug: string;
  icon: Vertical["icon"];
  /** Business type for /start?type= */
  setupType: string;
  pill: string;
  /** Completes "Online zakazivanje za …" */
  word: string;
  href: string;
  initial: string;
  name: string;
  typeLabel: string;
  /** Two services, or two classes with places left */
  items: { name: string; meta: string; price?: string; left?: number }[];
  day: string;
  /** The free time the client picks is the middle one */
  times: string[];
  caption: string;
  /** The two columns of the owner's calendar: staff, rooms, courts */
  cols: [string, string];
  /** Hour shown at the top of the calendar; the new booking lands two rows down */
  startHour: number;
};

type Labels = {
  title: string;
  sub: string;
  trust: string[];
  pickService: string;
  pickClass: string;
  booked: string;
  newBooking: string;
  remind: string;
  cancelled: string;
  slotFreed: string;
  slotFree: string;
  calendar: string;
  clientSees: string;
  youSee: string;
  today: string;
  busy: string;
  now: string;
  placesLeft: string;
  start: string;
  orWeSetUp: string;
  weSetUpLink: string;
  more: string;
  ask: string;
};

// One story per industry, in ms from the slide's start. Moments: 0 the client
// books (service, time, confirmation), 1 the owner sees it, 2 the reminder
// reaches the client, 3 the client cancels and the slot is free again.
const STEP_AT = [0, 700, 1400, 2000, 2400, 4700, 6700];
const SLIDE_MS = 9000;
const WORD_MS = 2000;
const MOMENT_STEP = [0, 4, 5, 6]; // first step of each moment
// With reduced motion nothing moves: show the owner seeing the booking
const REDUCED_STEP = 4;
// A first name for the owner's notification; names aren't translated
const CLIENTS = ["Ana", "Nikola", "Marija", "Petar", "Sara", "Luka", "Tom"];
// Two busy blocks per column; the new booking sits in the first column, row 2
const BUSY: [number, number][] = [[0, 0], [1, 3], [0, 4]];

// The visitor says what they do. Until then the headline word swaps every 2 s and
// the demo plays the first industry; a tap (or ?za=<slug> from a DM link) locks the
// word, the colour, the demo and the sign-up link to that industry. A phone (the
// client) beside a laptop (the owner's calendar) plays the story on a loop. It pauses
// while touched or hovered, off screen and in background tabs.
export function IndustryDemo({ slides, labels, startHref, contactHref }: { slides: DemoSlide[]; labels: Labels; startHref: string; contactHref: string }) {
  const [picked, setPicked] = useState<number | null>(null);
  // Until a pick, the headline word swaps every 2 s on its own clock
  const [word, setWord] = useState(0);
  const [wordPrev, setWordPrev] = useState(-1);
  const [step, setStep] = useState(0);
  const [held, setHeld] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reduce, setReduce] = useState(false);
  const root = useRef<HTMLElement>(null);
  const tiles = useRef<HTMLDivElement>(null);
  const playing = visible && !held && !reduce;
  const shown = reduce ? REDUCED_STEP : step;
  const moment = shown >= MOMENT_STEP[3] ? 3 : shown >= MOMENT_STEP[2] ? 2 : shown >= MOMENT_STEP[1] ? 1 : 0;
  const progress = shown >= 3 ? 3 : shown; // 0 nothing, 1 service, 2 time, 3 confirmed
  const index = picked ?? 0;
  const shownWord = picked ?? word;
  const s = slides[index];

  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Play only while at least a fifth of it is on screen and the tab is visible
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let inView = false;
    const sync = () => setVisible(inView && document.visibilityState === "visible");
    const io = new IntersectionObserver(([e]) => ((inView = e.isIntersecting), sync()), { threshold: 0.2 });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => (io.disconnect(), document.removeEventListener("visibilitychange", sync));
  }, []);

  // A link from a DM can open the page already on someone's industry: /?za=nokti
  useEffect(() => {
    const i = slides.findIndex((x) => x.slug === new URLSearchParams(location.search).get("za"));
    if (i >= 0) choose(i);
    // Runs once; `choose` only sets state
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap the headline word while the page is in view; with reduced motion it stays on the first
  useEffect(() => {
    if (!visible || reduce || picked !== null) return;
    const id = setInterval(() => {
      setWord((w) => {
        setWordPrev(w);
        return (w + 1) % slides.length;
      });
    }, WORD_MS);
    return () => clearInterval(id);
  }, [visible, reduce, picked, slides.length]);

  // Continue the story from the current step, so a pause resumes where it stopped
  useEffect(() => {
    if (!playing) return;
    const base = STEP_AT[step];
    const timers = STEP_AT.slice(step + 1).map((at, i) => setTimeout(() => setStep(step + 1 + i), at - base));
    // The story loops on the same industry
    timers.push(setTimeout(() => setStep(0), SLIDE_MS - base));
    return () => timers.forEach(clearTimeout);
  }, [playing, step, slides.length]);

  // Keep the chosen industry in view inside its own row, without moving the page
  useEffect(() => {
    const row = tiles.current;
    const tile = picked === null ? null : (row?.children[picked] as HTMLElement | undefined);
    if (!row || !tile) return;
    const left = tile.offsetLeft - (row.clientWidth - tile.offsetWidth) / 2;
    row.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
  }, [picked, reduce]);

  function choose(i: number) {
    setWordPrev(picked ?? word);
    setPicked(i);
    setStep(0);
  }

  const pick = 1;
  const service = s.items[0]?.name ?? "";
  const isClass = s.items.some((it) => it.left !== undefined);
  const client = CLIENTS[index % CLIENTS.length];
  const hold = {
    onPointerEnter: (e: React.PointerEvent) => e.pointerType === "mouse" && setHeld(true),
    onPointerLeave: (e: React.PointerEvent) => e.pointerType === "mouse" && setHeld(false),
    onTouchStart: () => setHeld(true),
    onTouchEnd: () => setTimeout(() => setHeld(false), 1500),
  };

  // The notification the owner gets; shown on the laptop and on the phone's calendar screen
  const toast = (
    <div className="idemo-toast">
      <span className="idemo-ic">
        <Mail className="size-4" />
      </span>
      <span className="min-w-0 text-left">
        {/* What Termin really sends the owner today is an email */}
        <b className="block text-[12.5px]">Email · {labels.newBooking}</b>
        <span className="block truncate text-[11.5px] text-muted">
          {client} · {s.times[pick]} · {service}
        </span>
      </span>
    </div>
  );
  const calendar = (
    <div className="idemo-cal idemo-slide">
      <div className="mb-2 flex items-center justify-between">
        <b className="text-[14px]">{labels.calendar}</b>
        <span className="text-[11.5px] text-muted">{labels.today}</span>
      </div>
      <div className="idemo-grid">
        <div className="idemo-gut">
          <div className="idemo-colh">&nbsp;</div>
          {[0, 1, 2, 3, 4].map((r) => (
            <div key={r}>{String(s.startHour + r).padStart(2, "0")}:00</div>
          ))}
        </div>
        {[0, 1].map((c) => (
          <div key={c}>
            <div className="idemo-colh">{s.cols[c]}</div>
            <div className="idemo-col">
              {BUSY.filter(([col]) => col === c).map(([, row]) => (
                <div key={row} className="idemo-blk" style={{ top: `calc(var(--row) * ${row} + 4px)` }}>
                  {labels.busy}
                </div>
              ))}
              {c === 0 && (
                <>
                  <div className="idemo-blk idemo-newb">
                    <b>{client}</b>
                    <small>{service}</small>
                  </div>
                  <div className="idemo-blk idemo-freeb">{labels.slotFree}</div>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <section ref={root} aria-labelledby="pick" className="idemo mx-auto w-full max-w-5xl" data-playing={playing || undefined}>
      {/* Industry colour for the demo itself; the sign-up button stays Termin teal */}
      <div data-accent={slides[shownWord].slug} className="text-center">
        <h1 id="pick" className="display scroll-mt-24 text-[clamp(1.9rem,8.4vw,3.2rem)] font-semibold leading-[1.04] tracking-[-0.035em] lg:text-[2.75rem]">
          {labels.title}{" "}
          {/* The changing word: screen readers hear the current one only */}
          <span className="idemo-rotor relative block h-[1.12em] overflow-hidden text-accent lg:inline-grid lg:align-top lg:text-left">
            {slides.map((x, i) => (
              <span key={x.slug} className="absolute inset-x-0 whitespace-nowrap lg:static lg:col-start-1 lg:row-start-1" data-pos={i === shownWord ? "in" : i === wordPrev ? "up" : "down"} aria-hidden={i !== shownWord}>
                {x.word}
              </span>
            ))}
          </span>
        </h1>
      </div>
      <p className="mx-auto mt-3 max-w-[30ch] text-center text-[17px] leading-snug text-muted text-balance sm:max-w-none lg:text-[18px]">{labels.sub}</p>

      {/* What do you do? One tap sets the headline, the demo and the sign-up link */}
      <div className="mt-4 flex flex-col items-center gap-2 lg:flex-row lg:justify-center lg:gap-3">
        <div ref={tiles} role="group" aria-label={labels.ask} className="idemo-tiles -mx-5 flex max-w-[100vw] gap-2 overflow-x-auto px-5 py-1 lg:mx-0 lg:flex-wrap lg:justify-center lg:overflow-visible lg:px-0">
          {slides.map((x, i) => (
            <button
              key={x.slug}
              type="button"
              data-accent={x.slug}
              aria-pressed={i === picked}
              onClick={() => choose(i)}
              className={`flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-[13.5px] font-semibold transition-colors ${i === picked ? "border-accent bg-accent-soft text-ink" : "border-line bg-surface text-ink hover:border-accent/60"}`}
            >
              <VerticalIcon icon={x.icon} className={`size-4 ${i === picked ? "text-accent" : "text-muted"}`} />
              {x.pill}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 flex justify-center">
        <Link href={picked === null ? startHref : `${startHref}?type=${s.setupType}`} className="btn-primary h-12 px-7 text-[16px]">
          {labels.start} <ArrowRight className="size-4" />
        </Link>
      </div>

      <div className="contents" data-accent={s.slug}>
        <div className="idemo-stage mx-auto mt-6 w-full max-w-[940px] lg:mt-6" data-m={moment} data-view={moment === 1 || moment === 3 ? "owner" : "client"} data-p={progress}>
          {/* The owner's laptop (wide screens) */}
          <div className="idemo-laptop" aria-hidden {...hold}>
            <div className="idemo-lid">
              <div className="idemo-lscreen">
                {toast}
                <div key={s.slug}>{calendar}</div>
              </div>
            </div>
            <div className="idemo-lbase" />
            <p className="idemo-cap">{labels.youSee}</p>
          </div>

          {/* The client's phone */}
          <div className="idemo-phonewrap grid justify-items-center">
            <div className="idemo-phone" aria-hidden {...hold}>
              <div className="idemo-screen">
                <div className="idemo-notch" />
                <div className="idemo-remind">
                  <span className="idemo-ic">
                    <Mail className="size-4" />
                  </span>
                  <span className="text-left">
                    {/* The client's reminder is an email too; SMS is not part of phase 1 */}
                    <b className="block text-[12.5px]">Email · {labels.remind.replace("{time}", s.times[pick])}</b>
                    <span className="block text-[11.5px] text-muted">
                      {s.name} · {service}
                    </span>
                  </span>
                </div>
                <div key={s.slug} className="idemo-view idemo-v-client idemo-slide">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-10 place-items-center rounded-full bg-accent-soft text-[18px] font-bold text-accent">{s.initial}</span>
                    <span>
                      <b className="block text-[15px] leading-tight">{s.name}</b>
                      <span className="text-[12px] text-muted">{s.typeLabel}</span>
                    </span>
                  </div>
                  <p className="mt-4 mb-2 text-[10.5px] font-bold uppercase tracking-[0.08em] text-muted">{isClass ? labels.pickClass : labels.pickService}</p>
                  {s.items.map((it, i) => (
                    <div key={it.name} className={`idemo-item ${i === 0 ? "is-first" : ""} mb-2 flex items-center justify-between rounded-[14px] px-3 py-2.5 text-[14px]`}>
                      <span>
                        {it.name}
                        <span className="mt-0.5 block text-[11.5px] text-muted">{it.left !== undefined ? `${it.meta} · ${it.left} ${labels.placesLeft}` : it.meta}</span>
                      </span>
                      {it.price && <b className="ml-2 shrink-0 whitespace-nowrap text-[14px]">{it.price}</b>}
                    </div>
                  ))}
                  <p className="mt-4 mb-2 text-[10.5px] font-bold uppercase tracking-[0.08em] text-muted">{s.day}</p>
                  <div className="flex gap-2">
                    {s.times.map((t, i) => (
                      <span key={t} className={`idemo-time ${i === pick ? "is-pick" : ""} flex-1 rounded-xl py-2.5 text-center text-[14px] font-semibold tabular-nums`}>
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="idemo-done">
                    <span className="idemo-tick">
                      <Check className="size-4" strokeWidth={3} />
                    </span>
                    <span className="t-book">
                      <b className="block text-[13.5px]">{labels.booked}</b>
                      <span className="text-[11.5px] opacity-70">
                        {s.times[pick]} · {service}
                      </span>
                    </span>
                    <span className="t-cancel">
                      <b className="block text-[13.5px]">{labels.cancelled}</b>
                      <span className="text-[11.5px] opacity-70">{labels.slotFreed}</span>
                    </span>
                  </div>
                </div>
                {/* On a phone the same screen flips to the owner's calendar */}
                <div className="idemo-view idemo-v-owner">
                  {toast}
                  <div key={s.slug}>{calendar}</div>
                </div>
              </div>
            </div>
            <p className="idemo-cap">
              <span className="hidden min-[900px]:inline">{labels.clientSees}</span>
              {/* On a phone the one device flips, so the label flips with it */}
              <span className="min-[900px]:hidden">{moment === 1 || moment === 3 ? labels.youSee : labels.clientSees}</span>
            </p>
          </div>
        </div>
        <p className="mx-auto mt-4 max-w-[34ch] text-center text-[13px] text-muted">
          {s.caption}.{" "}
          <Link href={s.href} className="link-draw font-medium text-ink whitespace-nowrap">
            {labels.more} <ArrowRight className="inline size-3.5" />
          </Link>
        </p>

      </div>

      <div className="mt-6 flex flex-col items-center gap-3">
        <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-[13.5px] text-muted">
          {labels.trust.map((x) => (
            <li key={x} className="flex items-center gap-1.5">
              <Check className="size-3.5 text-accent" strokeWidth={2.5} /> {x}
            </li>
          ))}
        </ul>
        <p className="text-[14px] text-muted">
          {labels.orWeSetUp}{" "}
          <a href={contactHref} target="_blank" rel="noreferrer" className="link-draw font-medium text-ink">
            {labels.weSetUpLink}
          </a>
        </p>
      </div>
    </section>
  );
}
