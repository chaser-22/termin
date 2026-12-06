"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

export type DemoSlide = {
  slug: string;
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
  times: string[];
  caption: string;
};

type Labels = {
  eyebrow: string;
  title: string;
  steps: string[];
  pickService: string;
  pickClass: string;
  booked: string;
  newBooking: string;
  now: string;
  placesLeft: string;
  start: string;
  orWeSetUp: string;
  weSetUpLink: string;
  more: string;
};

// The story on every slide, in ms from the slide's start: pick a service, pick
// the time, booked, the owner's notification drops in, all three steps lit.
const STEP_AT = [0, 900, 1800, 2500, 3300, 4300];
const SLIDE_MS = 5600;
// A first name for the owner's notification; names aren't translated
const CLIENTS = ["Ana", "Nikola", "Marija", "Petar", "Sara", "Luka", "Tom"];

// One phone that plays a short booking story for each industry, then moves on.
// It pauses while touched or hovered, off screen and in background tabs; pills
// jump straight to an industry. With reduced motion nothing moves: each slide
// shows its finished booking and the visitor picks industries by hand.
export function IndustryDemo({ slides, labels, startHref, contactHref }: { slides: DemoSlide[]; labels: Labels; startHref: string; contactHref: string }) {
  const [index, setIndex] = useState(0);
  // The word that just left rolls up; all others wait below
  const [prev, setPrev] = useState(-1);
  const [step, setStep] = useState(0);
  const [held, setHeld] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reduce, setReduce] = useState(false);
  const root = useRef<HTMLElement>(null);
  const pills = useRef<HTMLDivElement>(null);
  const playing = visible && !held && !reduce;
  const shownStep = reduce ? STEP_AT.length - 1 : step;
  const s = slides[index];

  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Play only while at least a third of it is on screen and the tab is visible
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let inView = false;
    const sync = () => setVisible(inView && document.visibilityState === "visible");
    const io = new IntersectionObserver(([e]) => ((inView = e.isIntersecting), sync()), { threshold: 0.33 });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => (io.disconnect(), document.removeEventListener("visibilitychange", sync));
  }, []);

  // Continue the story from the current step, so a pause resumes where it stopped
  useEffect(() => {
    if (!playing) return;
    const base = STEP_AT[step];
    const timers = STEP_AT.slice(step + 1).map((at, i) => setTimeout(() => setStep(step + 1 + i), at - base));
    timers.push(setTimeout(() => go((index + 1) % slides.length), SLIDE_MS - base));
    return () => timers.forEach(clearTimeout);
    // Re-planned on every step change; `go` only sets state
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, step, index, slides.length]);

  // Keep the active pill in view inside its own row, without moving the page
  useEffect(() => {
    const row = pills.current;
    const pill = row?.children[index] as HTMLElement | undefined;
    if (!row || !pill) return;
    const left = pill.offsetLeft - (row.clientWidth - pill.offsetWidth) / 2;
    row.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
  }, [index, reduce]);

  function go(i: number) {
    setPrev(index);
    setIndex(i);
    setStep(0);
  }

  const pick = s.items.length > 1 ? 1 : 0;
  const service = s.items[0]?.name ?? "";
  const isClass = s.items.some((it) => it.left !== undefined);

  return (
    <section ref={root} aria-labelledby="pick" className="idemo mx-auto mt-10 sm:mt-14 grid w-full max-w-5xl gap-6 lg:grid-cols-[1.05fr_1fr] lg:gap-x-14" data-playing={playing || undefined}>
      {/* Industry colour for the demo itself; the sign-up row below stays Termin teal */}
      <div className="contents" data-accent={s.slug}>
      <div className="text-center lg:text-left lg:self-end">
        <p className="text-[13.5px] font-semibold text-muted">{labels.eyebrow}</p>
        <h2 id="pick" className="display mt-2 scroll-mt-24 text-[clamp(1.9rem,6.4vw,3rem)] font-semibold leading-[1.06] tracking-[-0.03em]">
          {labels.title}{" "}
          {/* The changing word: screen readers hear the current one only */}
          <span className="idemo-rotor relative block h-[1.12em] overflow-hidden text-accent">
            {slides.map((x, i) => (
              <span key={x.slug} className="absolute inset-x-0 lg:right-auto whitespace-nowrap" data-pos={i === index ? "in" : i === prev ? "up" : "down"} aria-hidden={i !== index}>
                {x.word}
              </span>
            ))}
          </span>
        </h2>
        <ol className="mt-6 hidden lg:grid gap-2.5">
          {labels.steps.map((text, i) => {
            const on = shownStep >= [1, 4, 5][i];
            return (
              <li key={text} className={`flex items-center gap-2.5 text-[15.5px] transition-colors duration-300 ${on ? "text-ink" : "text-muted"}`}>
                <span className={`grid size-6 place-items-center rounded-full text-[12px] font-bold transition-colors duration-300 ${on ? "bg-accent text-accent-ink" : "bg-surface-2 text-muted"}`}>{i + 1}</span>
                {text}
              </li>
            );
          })}
        </ol>
      </div>

      {/* The phone */}
      <div className="grid justify-items-center lg:col-start-2 lg:row-span-3 lg:row-start-1">
        <div
          className="idemo-phone relative h-[500px] w-[280px] sm:h-[540px] sm:w-[300px] rounded-[42px] p-3"
          onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setHeld(false)}
          onTouchStart={() => setHeld(true)}
          onTouchEnd={() => setTimeout(() => setHeld(false), 1500)}
          aria-hidden
        >
          <div className="relative h-full overflow-hidden rounded-[32px] bg-surface">
            <div className="absolute left-1/2 top-2 z-20 h-6 w-[88px] -translate-x-1/2 rounded-full bg-[#050807]" />

            {/* The owner's notification */}
            <div className={`idemo-toast absolute inset-x-2.5 top-10 z-10 flex items-center gap-2.5 rounded-2xl border border-line/70 bg-surface-2/95 p-3 shadow-lg backdrop-blur ${shownStep >= 4 ? "is-on" : ""}`}>
              <span className="display grid size-9 shrink-0 place-items-center rounded-xl bg-[#6fc0c7] text-[17px] font-bold text-[#08191b]">T</span>
              <span className="min-w-0 text-left">
                <b className="block text-[13px]">{labels.newBooking}</b>
                <span className="block truncate text-[12px] text-muted">
                  {CLIENTS[index % CLIENTS.length]} · {s.times[1]} · {service}
                </span>
              </span>
              <span className="ml-auto self-start text-[11px] text-muted">{labels.now}</span>
            </div>

            <div key={s.slug} className="idemo-slide absolute inset-0 px-4 pb-4 pt-12 text-left">
              <div className="flex items-center gap-2.5">
                <span className="grid size-10 place-items-center rounded-full bg-accent-soft text-[18px] font-bold text-accent">{s.initial}</span>
                <span>
                  <b className="block text-[15px] leading-tight">{s.name}</b>
                  <span className="text-[12px] text-muted">{s.typeLabel}</span>
                </span>
              </div>
              <p className="mt-5 mb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">{isClass ? labels.pickClass : labels.pickService}</p>
              {s.items.map((it, i) => (
                <div key={it.name} className={`idemo-item relative mb-2 flex items-center justify-between rounded-[14px] border px-3 py-2.5 text-[14px] ${i === 0 && shownStep >= 1 ? "is-picked" : ""}`}>
                  <span>
                    {it.name}
                    <span className="mt-0.5 block text-[12px] text-muted">{it.left !== undefined ? `${it.meta} · ${it.left} ${labels.placesLeft}` : it.meta}</span>
                  </span>
                  {it.price && <b className="text-[14px]">{it.price}</b>}
                </div>
              ))}
              <p className="mt-4 mb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">{s.day}</p>
              <div className="flex gap-2">
                {s.times.map((t, i) => (
                  <span key={t} className={`idemo-time relative flex-1 rounded-xl border py-2.5 text-center text-[14px] font-semibold tabular-nums ${i === pick && shownStep >= 2 ? "is-picked" : ""}`}>
                    {t}
                  </span>
                ))}
              </div>
              <div className={`idemo-done absolute inset-x-4 bottom-4 flex items-center gap-2.5 rounded-2xl bg-ink p-3 text-bg ${shownStep >= 3 ? "is-on" : ""}`}>
                <span className="grid size-8 place-items-center rounded-full bg-accent text-accent-ink">
                  <Check className="size-4" strokeWidth={3} />
                </span>
                <span>
                  <b className="block text-[14px]">{labels.booked}</b>
                  <span className="text-[12px] opacity-70">
                    {s.times[pick]} · {service}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>
        <p className="mt-3 max-w-[30ch] text-center text-[13px] text-muted">
          {s.caption}.{" "}
          <Link href={s.href} className="link-draw font-medium text-ink whitespace-nowrap">
            {labels.more} <ArrowRight className="inline size-3.5" />
          </Link>
        </p>
      </div>

      {/* Industries: the line under the active one fills while its story plays */}
      <div ref={pills} className="idemo-pills -mx-5 flex gap-2 overflow-x-auto px-5 py-1 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0" role="tablist" aria-label={labels.eyebrow}>
        {slides.map((x, i) => (
          <button
            key={x.slug}
            type="button"
            role="tab"
            aria-selected={i === index}
            onClick={() => go(i)}
            className={`relative shrink-0 overflow-hidden rounded-full border px-3.5 py-2 text-[13.5px] font-medium transition-colors ${i === index ? "border-accent/60 text-ink" : "border-line text-muted hover:text-ink hover:border-line"}`}
          >
            {x.pill}
            {i === index && !reduce && <span key={index} className="idemo-bar absolute bottom-0 left-0 h-[2px] bg-accent" />}
          </button>
        ))}
      </div>

      </div>

      <div className="flex flex-col items-center gap-3 lg:items-start lg:self-start">
        <Link href={startHref} className="btn-primary h-12 px-7 text-[16px]">
          {labels.start} <ArrowRight className="size-4" />
        </Link>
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
