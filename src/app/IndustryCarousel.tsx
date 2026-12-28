"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Clock, Laptop, Link2, Mail, Smartphone, Users, BatteryFull, Wifi, Calendar, Camera, Cloud, Compass, MapPin, MessageCircle, Music, Phone, Settings, ChevronDown, SquarePlus, Menu, Image as ImageIcon, Calculator, StickyNote, Wallet, House, Search, Clapperboard, User, Sun } from "lucide-react";
import { VerticalIcon } from "@/components/VerticalIcon";
import type { Vertical } from "@/lib/verticals";

export type CarouselCard = {
  slug: string;
  href: string;
  icon: Vertical["icon"] | "more";
  title: string;
  line: string;
  /** A small example booking page */
  preview: {
    initial: string;
    name: string;
    typeLabel: string;
    items: { name: string; meta: string; price?: string; left?: number }[];
    nextFree: { day: string; time: string };
    arrive: { bio2: string; follow: string; message: string; caption: string; link: string };
    /** The two columns of the owner's calendar: staff, rooms, courts */
    cols: [string, string];
    /** The second step books a room, court or gear rather than a person */
    byResource: boolean;
  };
};

export type Labels = { now: string; pickService: string; pickClass: string; example: string; nextFree: string; open: string; prev: string; next: string; swipeHint: string; placesLeft: string; booked: string; newBooking: string; yourCalendar: string; ownerSees: string; busy: string; clientRole: string; clientSide: string; ownerRole: string; ownerSide: string; confirm: string; today: string; chooseService: string; chooseStaff: string; chooseResource: string; anyStaff: string; anyResource: string; chooseTime: string; yourDetails: string; name: string; phone: string; email: string; emailHint: string; note: string; priceOnRequest: string; days: string[]; confirmedTitle: string; seeYou: string; bookedService: string; bookedWhen: string; bookedStaff: string; bookedReserved: string; addToCalendar: string; cancelBooking: string };

// Industries as a native swipe carousel (CSS scroll snap). The centred card is
// full size; neighbours shrink and fade with their distance from the centre
// (a CSS scroll timeline in globals.css, so no script runs per frame to draw it). Dots, arrows and arrow keys
// jump directly, so nobody has to swipe to find their business.
export function IndustryCarousel({ cards, labels }: { cards: CarouselCard[]; labels: Labels }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  // Bumped each time the centred demo finishes a loop: the "next" arrow pulses and names the next industry
  const [hint, setHint] = useState({ slide: -1, n: 0 });
  // only shows on the slide it was raised for; moving on hides it until that slide's own timer fires
  const nudge = hint.slide === active ? hint.n : 0;

  const centerOf = (el: HTMLElement) => el.offsetLeft + el.offsetWidth / 2;

  const goTo = useCallback((i: number) => {
    const t = track.current;
    const el = t?.children[i] as HTMLElement | undefined;
    if (!t || !el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    t.scrollTo({ left: centerOf(el) - t.clientWidth / 2, behavior: reduce ? "auto" : "smooth" });
  }, []);

  useEffect(() => {
    const t = track.current;
    if (!t) return;
    const items = Array.from(t.children) as HTMLElement[];
    let frame = 0;
    const update = () => {
      frame = 0;
      const mid = t.scrollLeft + t.clientWidth / 2;
      let best = 0;
      let bestDist = Infinity;
      items.forEach((el, i) => {
        const dist = Math.abs(centerOf(el) - mid);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      });
      setActive(best);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    t.addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      t.removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, []);

  // Every 20 seconds on whichever slide is centred, point at the next industry (the arrow
  // lights up and names it), so visitors see there is more to swipe to. Moving to another
  // slide restarts the 20 seconds there.
  useEffect(() => {
    const t = track.current;
    if (!t || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      const r = t.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight || document.hidden) return;
      setHint((h) => ({ slide: active, n: h.n + 1 }));
    }, 20000);
    return () => clearInterval(timer);
  }, [active]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goTo(Math.min(cards.length - 1, active + 1));
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goTo(Math.max(0, active - 1));
    }
  };
  // A card off to the side comes to the centre first; the centred one opens
  const onCardClick = (i: number) => (e: MouseEvent) => {
    if (i !== active) {
      e.preventDefault();
      goTo(i);
    }
  };

  // Teal stays the Termin colour (headline, sign-up buttons); the arrows and dots
  // around the cards wear the centred industry's colour, like the card itself
  return (
    <div className="swipe relative" onKeyDown={onKey} data-accent={cards[active]?.slug}>
      {/* Desktop: every industry one click away, above the big stage, always in one row
          (it scrolls sideways instead of wrapping if a window is too narrow) */}
      <div className="mt-6 hidden lg:flex flex-wrap justify-center gap-2 px-1 py-0.5">
        {cards.map((c, i) => (
          <button
            key={c.slug}
            type="button"
            onClick={() => goTo(i)}
            aria-current={i === active ? "true" : undefined}
            className={`h-11 shrink-0 whitespace-nowrap rounded-full border px-4 xl:px-5 text-[15px] xl:text-[16px] font-semibold transition cursor-pointer ${
              i === active ? "border-transparent bg-ink text-bg" : "border-line text-muted hover:text-ink hover:border-ink/40"
            }`}
          >
            {c.title}
          </button>
        ))}
      </div>
      <div className="relative">
      <div
        ref={track}
        role="list"
        aria-roledescription="carousel"
        className="swipe-track flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain py-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {cards.map((c, i) => (
          <div key={c.slug} role="listitem" className="swipe-item shrink-0 snap-center" data-accent={c.slug}>
            <Link
              href={c.href}
              onClick={onCardClick(i)}
              onFocus={() => goTo(i)}
              aria-current={i === active ? "true" : undefined}
              className="swipe-card group relative flex h-full flex-col overflow-hidden rounded-[34px] border p-4 min-[360px]:p-5 sm:p-8 outline-none"
            >
              {/* A soft wash of the industry colour at the top of the card */}
              <span aria-hidden className="swipe-wash" />
              {/* The industry, centred */}
              <span className="relative flex flex-col items-center text-center">
                <span className="flex items-center justify-center gap-3">
                  <span className="grid shrink-0 place-items-center size-12 sm:size-14 rounded-[18px] bg-accent text-accent-ink shadow-[0_10px_24px_-10px_var(--accent)]">
                    <VerticalIcon icon={c.icon} className="size-6 sm:size-7" strokeWidth={1.8} />
                  </span>
                  <span className="text-[24px] sm:text-[32px] font-semibold leading-tight tracking-[-0.025em] text-balance">{c.title}</span>
                </span>
                {/* "your business" has no industry page, so it says what it means instead */}
                {c.slug === "other" && <span className="mt-2 text-[15px] sm:text-[17px] text-muted text-balance">{c.line}</span>}
                <span className="mt-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted/80">{labels.example}</span>
              </span>

              <SplitDemo preview={c.preview} labels={labels} />

              {/* Outlined, so it doesn't compete with the filled sign-up button under the carousel.
                  The "your business" card leads to sign-up, so that button is enough there. */}
              {c.slug !== "other" && (
                <span className="relative mx-auto mt-5 sm:mt-6 flex h-11 w-fit items-center justify-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--accent)_45%,transparent)] px-6 text-[15px] font-semibold text-accent transition group-hover:bg-accent-soft group-active:scale-[0.98]">
                  {labels.open} <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                </span>
              )}
            </Link>
          </div>
        ))}
      </div>

      {/* Desktop: big arrows beside the centred card, where the eye already is */}
      <button
        type="button"
        onClick={() => goTo(Math.max(0, active - 1))}
        disabled={active === 0}
        aria-label={labels.prev}
        className="swipe-side swipe-side-prev hidden sm:grid place-items-center rounded-full border border-[var(--glass-border)] bg-glass-strong text-ink shadow-lift backdrop-blur-xl hover:bg-surface hover:scale-105 active:scale-95 disabled:pointer-events-none disabled:opacity-0 cursor-pointer"
      >
        <ChevronLeft className="size-7" />
      </button>
      <button
        type="button"
        onClick={() => goTo(Math.min(cards.length - 1, active + 1))}
        disabled={active === cards.length - 1}
        aria-label={labels.next}
        className="swipe-side swipe-side-next hidden sm:grid place-items-center rounded-full bg-accent text-accent-ink shadow-[0_16px_36px_-14px_var(--accent)] hover:bg-accent-hover hover:scale-105 active:scale-95 disabled:pointer-events-none disabled:opacity-0 cursor-pointer"
      >
        <ChevronRight className="size-7" />
        {nudge > 0 && <span key={nudge} aria-hidden className="swipe-nudge-ring" />}
        {nudge > 0 && <span key={`g${nudge}`} aria-hidden className="swipe-nudge-glow" />}
      </button>
      {nudge > 0 && active < cards.length - 1 && (
        <span key={nudge} aria-hidden className="swipe-next-hint hidden sm:flex items-center gap-1.5 rounded-full border border-[var(--glass-border)] bg-glass-strong px-3.5 py-2 text-[14px] font-semibold text-ink shadow-lift backdrop-blur-xl">
          {cards[active + 1]?.title}
          <ChevronRight className="size-4 text-accent" />
        </span>
      )}
      </div>

      {/* Position and direct jumps */}
      <div className="mt-1 flex items-center justify-center gap-2.5 sm:gap-4">
        <button type="button" onClick={() => goTo(Math.max(0, active - 1))} disabled={active === 0} aria-label={labels.prev} className="grid sm:hidden shrink-0 place-items-center size-11 rounded-full border border-[var(--glass-border)] bg-glass-strong text-ink shadow-soft backdrop-blur-xl hover:bg-surface active:scale-95 disabled:opacity-35 disabled:shadow-none transition cursor-pointer">
          <ChevronLeft className="size-6" />
        </button>
        <div className="flex items-center">
          {cards.map((c, i) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => goTo(i)}
              aria-label={c.title}
              aria-current={i === active ? "true" : undefined}
              className="grid place-items-center h-8 w-6 sm:w-7 cursor-pointer"
            >
              <span className={`block h-2 rounded-full transition-all duration-300 ${i === active ? "w-6 sm:w-7 bg-accent" : "w-2 bg-muted/45 hover:bg-muted/70"}`} />
            </button>
          ))}
        </div>
        <button type="button" onClick={() => goTo(Math.min(cards.length - 1, active + 1))} disabled={active === cards.length - 1} aria-label={labels.next} className="relative grid sm:hidden shrink-0 place-items-center size-11 rounded-full bg-accent text-accent-ink shadow-[0_12px_28px_-12px_var(--accent)] hover:bg-accent-hover active:scale-95 disabled:opacity-35 disabled:shadow-none transition cursor-pointer">
          <ChevronRight className="size-6" />
          {nudge > 0 && <span key={nudge} aria-hidden className="swipe-nudge-ring" />}
        {nudge > 0 && <span key={`g${nudge}`} aria-hidden className="swipe-nudge-glow" />}
        </button>
      </div>
      <p className="mt-2 text-center text-[14px] text-muted sm:hidden">{labels.swipeHint}</p>
    </div>
  );
}

/** Both sides of one booking, animated on the shared --loop. It plays inside an element
 *  with `.swipe-card[aria-current]` within `.swipe` (the homepage carousel, or an industry page). */
export function SplitDemo({ preview, labels }: { preview: CarouselCard["preview"]; labels: Labels }) {
  return (
    // Both sides of one booking at once: the client books (top / left),
    // the owner sees it arrive (bottom / right), joined by a dot that
    // travels from the client's Potvrdi to the owner's calendar.
    <span className="split relative mt-4 sm:mt-5 grid flex-1 lg:grid-cols-[minmax(0,300px)_minmax(28px,96px)_minmax(0,860px)] lg:justify-center lg:items-stretch">
      {/* ---- the client */}
      <span className="flex min-w-0 flex-col">
        <SideLabel role={labels.clientRole} icon={<Smartphone className="size-[18px]" />}>{labels.clientSide}</SideLabel>
        <span className="swipe-preview relative mx-auto flex w-full max-w-[360px] flex-1 flex-col overflow-hidden rounded-[48px] border-[10px] border-[#1a1d22] bg-bg px-3 pb-7 pt-10 min-[360px]:px-4 shadow-lift ring-[3px] ring-ink/35 lg:min-h-[560px]">
          {/* the phone: status bar and home bar */}
          <span aria-hidden className="absolute inset-x-6 top-2.5 z-20 flex items-center justify-between text-[11px] font-semibold tabular-nums"><span>9:41</span><span className="flex items-center gap-1"><Wifi className="size-3" /><BatteryFull className="size-4" /></span></span>
          <span aria-hidden className="absolute bottom-2 left-1/2 z-20 h-1 w-24 -translate-x-1/2 rounded-full bg-ink/40" />
          <span aria-hidden className="absolute -right-[13px] top-24 z-20 h-12 w-[3px] rounded-r bg-ink/50" />
          <span aria-hidden className="absolute -left-[13px] top-20 z-20 h-8 w-[3px] rounded-l bg-ink/50" />
          {/* the phone: notch */}
          <span aria-hidden className="absolute left-1/2 top-1.5 z-20 h-4 w-20 -translate-x-1/2 rounded-full bg-[#1a1d22]" />
          <HomeScene />
          <ArriveScene arrive={preview.arrive} name={preview.name} bio={preview.typeLabel} initial={preview.initial} />
          <BookingSteps preview={preview} labels={labels} />
        </span>
      </span>

      {/* ---- the link between them */}
      <span aria-hidden className="split-link relative mx-auto block h-9 w-px lg:my-auto lg:h-px lg:w-full">
        <span className="absolute inset-0 bg-[repeating-linear-gradient(to_bottom,var(--line)_0_4px,transparent_4px_8px)] lg:bg-[repeating-linear-gradient(to_right,var(--line)_0_4px,transparent_4px_8px)]" />
        <span className="split-dot absolute left-1/2 top-0 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent shadow-[0_0_0_5px_color-mix(in_srgb,var(--accent)_22%,transparent),0_0_18px_var(--accent)] lg:left-0 lg:top-1/2" />
        <ChevronDown className="absolute -bottom-2 left-1/2 size-4 -translate-x-1/2 text-muted lg:hidden" />
        <ChevronRight className="absolute -right-2 top-1/2 hidden size-4 -translate-y-1/2 text-muted lg:block" />
      </span>

      {/* ---- the owner */}
      <OwnerSide preview={preview} labels={labels} />
    </span>
  );
}

/** Times around `time`, `d` minutes apart */
function shift(time: string, d: number): string {
  const [h, m] = time.split(":").map(Number);
  const t = (((h * 60 + m + d) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

/** The booking page exactly as a client goes through it (app/[slug]/BookingFlow and the
 *  confirmation page): service, who or which room, day and time, their details, then the
 *  confirmation. Without motion only the first screen shows. */
function BookingSteps({ preview, labels }: { preview: CarouselCard["preview"]; labels: Labels }) {
  const service = preview.items[0];
  const day = preview.nextFree.day.split(" · ")[0];
  const dayIndex = day === labels.today ? 0 : 1;
  const time = preview.nextFree.time;
  const who = preview.cols[0];
  // a few taken times around the free one, so the grid looks like a real day
  const times = [-90, -60, -30, 0, 30, 60].map((d) => ({ t: shift(time, d), taken: d === -60 || d === 30 }));
  const price = (p?: string) => (p && p !== "—" ? p : labels.priceOnRequest);
  const title = "text-[15px] font-semibold tracking-[-0.01em]";
  return (
    <span className="flex min-h-0 flex-1 flex-col">
      {/* the business */}
      <span className="flex items-center gap-2.5">
        <span className="grid shrink-0 place-items-center size-10 rounded-full bg-accent text-accent-ink display text-[18px]">{preview.initial}</span>
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[14.5px] font-semibold tracking-[-0.01em]">{preview.name}</span>
          <span className="block truncate text-[11px] text-muted">{preview.typeLabel}</span>
        </span>
      </span>
      {/* how far along: four steps */}
      <span className="mt-3 block h-1 overflow-hidden rounded-full bg-line/60">
        <span className="bk-progress block h-full origin-left rounded-full bg-accent" />
      </span>

      <span className="relative mt-3 block h-[352px] lg:h-auto lg:flex-1">
        {/* 1. service */}
        <span className="bk-s1 absolute inset-0 flex flex-col">
          <span className={title}>{labels.chooseService}</span>
          <span className="mt-2.5 flex flex-col gap-2">
            {preview.items.map((it, n) => (
              <span key={it.name} className="relative block"><span className={`${n === 0 ? "bk-pick" : ""} relative flex items-center gap-3 overflow-hidden rounded-2xl border border-line/60 bg-surface/80 px-3 py-2.5`}>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-[13.5px] font-semibold">{it.name}</span>
                  <span className="mt-0.5 flex items-center gap-1 text-[11px] text-muted tabular-nums">
                    {it.left !== undefined ? <Users className="size-3" /> : <Clock className="size-3" />}
                    {it.left !== undefined ? `${it.meta} · ${it.left} ${labels.placesLeft}` : it.meta}
                  </span>
                </span>
                <span className="shrink-0 text-right text-[12.5px] font-semibold tabular-nums">{price(it.price)}</span>
                {n === 0 && <span className="bk-tap bk-tap-1" />}
              </span>
              {n === 0 && <Finger n={1} at="left-[72%]" />}
              </span>
            ))}
          </span>
        </span>

        {/* 2. with whom, or which room / court */}
        <span className="bk-s2 absolute inset-0 flex flex-col">
          <span className={title}>{preview.byResource ? labels.chooseResource : labels.chooseStaff}</span>
          <span className="mt-1 block truncate text-[11.5px] text-muted">{service?.name}</span>
          <span className="mt-2.5 flex flex-col gap-2">
            {[preview.byResource ? labels.anyResource : labels.anyStaff, ...preview.cols].map((name, k) => (
              <span key={name} className="relative block"><span className={`${k === 1 ? "bk-who" : ""} relative flex items-center gap-3 overflow-hidden rounded-2xl border border-line/60 bg-surface/80 px-3 py-2`}>
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-[13px] font-bold text-accent">
                  {k === 0 ? <Users className="size-4" /> : name.charAt(0)}
                </span>
                <span className="truncate text-[13.5px] font-semibold">{name}</span>
                {k === 1 && <span className="bk-tap bk-tap-2" />}
              </span>
              {k === 1 && <Finger n={2} at="left-[72%]" />}
              </span>
            ))}
          </span>
        </span>

        {/* 3. day and time */}
        <span className="bk-s3 absolute inset-0 flex flex-col">
          <span className={title}>{labels.chooseTime}</span>
          <span className="mt-1 block truncate text-[11.5px] text-muted">{service?.name} · {who}</span>
          <span className="mt-2.5 grid grid-cols-5 gap-1">
            {labels.days.map((dn, k) => (
              <span key={dn} className={`flex flex-col items-center rounded-xl py-1.5 leading-tight ${k === dayIndex ? "bg-ink text-bg" : "border border-line/60 text-ink/80"}`}>
                <span className="text-[10px] font-semibold uppercase opacity-70">{dn}</span>
                <span className="text-[14px] font-semibold tabular-nums">{14 + k}</span>
              </span>
            ))}
          </span>
          <span className="mt-3 grid grid-cols-3 gap-1.5">
            {times.map(({ t, taken }) => (
              <span key={t} className="relative block"><span className={`relative block overflow-hidden rounded-xl py-2 text-center text-[13px] font-semibold tabular-nums ${taken ? "text-muted/50 line-through decoration-1" : t === time ? "bk-time border border-line/70" : "border border-line/70"}`}>
                {t}
                {t === time && <span className="bk-tap bk-tap-3" />}
              </span>
              {t === time && <Finger n={3} at="left-1/2" />}
              </span>
            ))}
          </span>
        </span>

        {/* 4. their details: name and phone are required, email and a note are optional;
            the confirm button sits in the bar at the bottom, as on the real page */}
        <span className="bk-s4 absolute inset-0 flex flex-col">
          <span className={title}>{labels.yourDetails}</span>
          {[
            { label: labels.name, value: "Ana Petrović", n: 1 },
            { label: labels.phone, value: "067 123 456", n: 2 },
            { label: labels.email, value: "ana@gmail.com", n: 3, hint: labels.emailHint },
            { label: labels.note, value: "", n: 4 },
          ].map((f) => (
            <span key={f.n} className="mt-2 block">
              <span className="block truncate text-[10.5px] font-semibold text-muted">{f.label}</span>
              <span className={`bk-f${f.n} mt-0.5 flex h-8 items-center rounded-lg border border-line/70 bg-surface/80 px-2.5 text-[12.5px]`}>
                {f.value && <span className={`bk-f${f.n}-text whitespace-nowrap`}>{f.value}</span>}
              </span>
              {f.hint && <span className="mt-0.5 block truncate text-[10px] text-muted">{f.hint}</span>}
            </span>
          ))}
          <span className="mt-auto flex items-center gap-2 rounded-[22px] bg-[var(--pill-bg)] py-1.5 pl-3.5 pr-1.5 text-[var(--pill-fg)]">
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[10.5px] opacity-85">{day} · {price(service?.price)} · {who}</span>
              <span className="display block text-[19px] text-[var(--pill-time)] tabular-nums">{time}</span>
            </span>
            <span className="relative flex shrink-0">
            <span className="bk-confirm relative flex h-9 shrink-0 items-center gap-1.5 overflow-hidden rounded-full bg-accent px-3.5 text-[13px] font-semibold text-accent-ink">
              {labels.confirm} <Check className="size-3.5" strokeWidth={3} />
              <span className="bk-tap bk-tap-4" />
            </span>
            <Finger n={4} at="left-1/2" />
            </span>
          </span>
        </span>

        {/* 5. the confirmation page */}
        <span className="bk-s5 absolute inset-0 flex flex-col items-center text-center">
          <span className="bk-check mt-1 grid size-12 place-items-center rounded-full bg-accent text-accent-ink shadow-[0_10px_28px_-8px_var(--accent)]">
            <Check className="size-6" strokeWidth={3} />
          </span>
          <span className="mt-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">{labels.confirmedTitle}</span>
          <span className="display mt-0.5 text-[24px] font-semibold leading-tight">{labels.seeYou}</span>
          <span className="mt-3 block w-full rounded-2xl border border-line/60 bg-surface/80 p-3 text-left text-[12px]">
            <span className="flex justify-between gap-2"><span className="text-muted">{labels.bookedService}</span><span className="truncate font-semibold">{service?.name}</span></span>
            <span className="mt-1.5 flex justify-between gap-2"><span className="text-muted">{labels.bookedWhen}</span><span className="font-semibold tabular-nums">{day} · {time}</span></span>
            <span className="mt-1.5 flex justify-between gap-2"><span className="text-muted">{preview.byResource ? labels.bookedReserved : labels.bookedStaff}</span><span className="truncate font-semibold">{who}</span></span>
          </span>
          <span className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-full bg-accent text-[13px] font-semibold text-accent-ink">
            <Calendar className="size-4" /> {labels.addToCalendar}
          </span>
          <span className="mt-2.5 text-[12px] font-semibold text-muted">{labels.cancelBooking}</span>
        </span>
      </span>
    </span>
  );
}

/** The fingertip that presses the tapped row, time or button of the booking page; each one
 *  plays on its own keyframes (bk-finger-1..4), timed to that step's tap highlight. */
function Finger({ n, at }: { n: number; at: string }) {
  return (
    <span
      aria-hidden
      className={`bk-finger bk-finger-${n} pointer-events-none absolute ${at} top-1/2 z-10 -ml-[18px] -mt-[18px] block size-9 rounded-full bg-ink/25 ring-2 ring-ink/40`}
    />
  );
}

// ------------------------------------------------------------ story scenes

/** A QR-style pattern (drawn, not a real code) that stays the same for each business */
export function QrPattern({ seed }: { seed: string }) {
  const n = 21;
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const cells: [number, number][] = [];
  const finder = (x: number, y: number) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (finder(x, y)) continue;
      h = Math.imul(h ^ (x * 31 + y), 2246822507) >>> 0;
      if (h % 100 < 46) cells.push([x, y]);
    }
  }
  const eye = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width={7} height={7} rx={1.6} fill="currentColor" />
      <rect x={x + 1} y={y + 1} width={5} height={5} rx={1.1} fill="var(--surface)" />
      <rect x={x + 2} y={y + 2} width={3} height={3} rx={0.7} fill="currentColor" />
    </g>
  );
  return (
    <svg viewBox={`0 0 ${n} ${n}`} className="size-full" aria-hidden>
      {eye(0, 0)}
      {eye(n - 7, 0)}
      {eye(0, n - 7)}
      {cells.map(([x, y]) => (
        <rect key={`${x}.${y}`} x={x + 0.08} y={y + 0.08} width={0.84} height={0.84} rx={0.25} fill="currentColor" />
      ))}
    </svg>
  );
}

/** Beat 1: a client scans the business's QR code (the one Termin gives them to print) */
type AppDef = { label: string; bg: string; fg?: string; Icon: typeof Phone };
const APP: Record<string, AppDef> = {
  phone: { label: "Phone", bg: "#34c759", Icon: Phone },
  browser: { label: "Browser", bg: "#2f7bf5", Icon: Compass },
  messages: { label: "Messages", bg: "#30d158", Icon: MessageCircle },
  mail: { label: "Mail", bg: "#3b9cf8", Icon: Mail },
  camera: { label: "Camera", bg: "#8e8e93", Icon: Camera },
  maps: { label: "Maps", bg: "#5ac26b", Icon: MapPin },
  clock: { label: "Clock", bg: "#1c1c1e", Icon: Clock },
  music: { label: "Music", bg: "#fb5c74", Icon: Music },
  calendar: { label: "Calendar", bg: "#f5f5f7", fg: "#e5484d", Icon: Calendar },
  weather: { label: "Weather", bg: "#4aa8ff", Icon: Cloud },
  settings: { label: "Settings", bg: "#8e8e93", Icon: Settings },
  photos: { label: "Photos", bg: "#f5f5f7", fg: "#f59e0b", Icon: ImageIcon },
  calculator: { label: "Calculator", bg: "#ff9f0a", Icon: Calculator },
  notes: { label: "Notes", bg: "#ffd60a", fg: "#7a5b00", Icon: StickyNote },
  wallet: { label: "Wallet", bg: "#1c1c1e", Icon: Wallet },
};
/** App icons wear the site's own colours (the centred industry's accent), in a few tints,
 *  so only Instagram keeps its brand gradient and stands out. */
const TONES: { bg: string; fg: string }[] = [
  { bg: "var(--accent)", fg: "var(--accent-ink)" },
  { bg: "color-mix(in srgb, var(--accent) 22%, var(--surface))", fg: "var(--accent)" },
  { bg: "color-mix(in srgb, var(--accent) 58%, #000)", fg: "#fff" },
  { bg: "var(--surface)", fg: "var(--accent)" },
  { bg: "color-mix(in srgb, var(--accent) 38%, var(--bg))", fg: "var(--ink)" },
];
/** glass: the phone's home screen, where every icon is the same frosted tile so only Instagram stands out */
function AppTile({ id, size, glass, className = "", children }: { id: string; size: number; glass?: boolean; className?: string; children?: ReactNode }) {
  const app = APP[id];
  const tone = TONES[Object.keys(APP).indexOf(id) % TONES.length];
  if (glass)
    return (
      <span className={`${className} home-tile relative grid place-items-center`} style={{ width: size, height: size, borderRadius: size * 0.27 }}>
        <app.Icon style={{ width: size * 0.48, height: size * 0.48 }} strokeWidth={1.9} />
        {children}
      </span>
    );
  return (
    <span className={`${className} relative grid place-items-center shadow-[0_2px_6px_rgb(0_0_0/0.25)] ring-1 ring-white/10`} style={{ width: size, height: size, borderRadius: size * 0.28, background: tone.bg, color: tone.fg }}>
      <app.Icon style={{ width: size * 0.52, height: size * 0.52 }} strokeWidth={1.8} />
      {children}
    </span>
  );
}

/** The phone's home screen, where the story starts: a clock and weather widget, one row of
 *  frosted apps with Instagram lit up (its badge says there is news), and the dock. A fingertip
 *  taps Instagram and the app opens out of it. Only numbers on it, so it needs no translation. */
function HomeScene() {
  const apps = ["calendar", "ig", "camera", "maps", "photos", "music", "notes", "settings"];
  return (
    <span aria-hidden className="demo-home home-wall absolute inset-0 z-10 flex flex-col overflow-hidden rounded-[inherit] px-4 pt-11 lg:pt-12">
      {/* widgets */}
      <span className="grid grid-cols-2 gap-2.5">
        <span className="home-glass flex flex-col justify-between rounded-[20px] px-3 py-2.5">
          <span className="display text-[34px] font-semibold leading-none tracking-[-0.04em] tabular-nums">9:41</span>
          <span className="mt-2 flex items-center gap-1.5 text-[10.5px] font-semibold text-ink/70">
            <Calendar className="size-3" />
            <span className="h-1 flex-1 rounded-full bg-[color-mix(in_srgb,var(--accent)_70%,transparent)]" />
            <span className="h-1 w-3 rounded-full bg-ink/25" />
          </span>
        </span>
        <span className="home-glass flex flex-col justify-between rounded-[20px] px-3 py-2.5">
          <span className="flex items-start justify-between">
            <span className="display text-[26px] font-semibold leading-none tabular-nums">24°</span>
            <Sun className="size-5 text-[#ffc94a]" strokeWidth={2.2} />
          </span>
          {/* the next hours, as little bars */}
          <span className="mt-2 flex h-5 items-end gap-[3px]">
            {[45, 60, 80, 100, 85, 65, 50].map((h, k) => (
              <span key={k} className="flex-1 rounded-full bg-ink/30" style={{ height: `${h}%` }} />
            ))}
          </span>
        </span>
      </span>
      {/* apps */}
      <span className="mt-4 grid grid-cols-4 gap-x-2 gap-y-3 lg:mt-5 lg:gap-y-4">
        {apps.map((id) =>
          id === "ig" ? (
            <span key={id} className="flex flex-col items-center gap-1">
              <span className="demo-ig relative grid size-[50px] place-items-center rounded-[14px] shadow-[0_0_0_2.5px_rgb(255_255_255/0.6),0_8px_22px_rgb(238_42_123/0.55)]" style={{ background: "radial-gradient(circle at 30% 107%, #fdf497 0%, #fd5949 45%, #d6249f 60%, #285aeb 90%)" }}>
                <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="white" strokeWidth="2">
                  <rect x="4" y="4" width="16" height="16" rx="5" />
                  <circle cx="12" cy="12" r="3.6" />
                  <circle cx="17" cy="7" r="0.9" fill="white" stroke="none" />
                </svg>
                <span className="absolute -right-2 -top-2 grid size-[20px] place-items-center rounded-full bg-[#ff3b30] text-[12px] font-bold text-white ring-2 ring-white/90">1</span>
                <span className="demo-hand absolute left-[28px] top-[28px] z-10 block size-9 rounded-full bg-white/45 ring-2 ring-white/80" />
              </span>
              <span className="text-[10px] font-semibold leading-none text-ink">Instagram</span>
            </span>
          ) : (
            <span key={id} className="flex flex-col items-center gap-1">
              <AppTile id={id} size={46} glass />
              <span className="text-[10px] leading-none text-ink/70">{APP[id].label}</span>
            </span>
          ),
        )}
      </span>
      {/* which home page this is */}
      <span className="mt-auto mb-[86px] flex justify-center gap-1.5">
        <span className="size-1.5 rounded-full bg-ink/80" />
        <span className="size-1.5 rounded-full bg-ink/25" />
        <span className="size-1.5 rounded-full bg-ink/25" />
      </span>
      {/* the dock */}
      <span className="home-glass absolute inset-x-3 bottom-6 flex justify-around rounded-[26px] p-2.5">
        {["phone", "browser", "messages", "mail"].map((id) => (
          <AppTile key={id} id={id} size={46} glass />
        ))}
      </span>
    </span>
  );
}

/** The Instagram app, full screen on the phone: the business's profile with the booking
 *  link in the bio. A fingertip presses the link. */
function ArriveScene({ arrive, name, bio, initial }: { arrive: NonNullable<CarouselCard["preview"]>["arrive"]; name: string; bio: string; initial: string }) {
  const handle = arrive.link.replace("termin.me/", "");
  return (
    <span aria-hidden className="demo-arrive absolute inset-0 z-10 flex flex-col rounded-[inherit] bg-bg px-4 pb-6 pt-11 text-left text-ink">
      <span className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1 text-[16px] font-bold">
          <span className="truncate">{handle}</span>
          <ChevronDown className="size-4 shrink-0" />
        </span>
        <span className="flex shrink-0 items-center gap-3.5">
          <SquarePlus className="size-5" />
          <Menu className="size-5" />
        </span>
      </span>
      <span className="mt-3 flex items-center gap-4">
        <span className="grid size-[74px] shrink-0 place-items-center rounded-full bg-accent text-accent-ink display text-[28px] ring-2 ring-offset-2 ring-offset-bg ring-accent">{initial}</span>
        <span className="grid flex-1 grid-cols-3 text-center leading-tight">
          <span><b className="block text-[16px]">248</b><span className="text-[11.5px] text-muted">posts</span></span>
          <span><b className="block text-[16px]">1.9k</b><span className="text-[11.5px] text-muted">followers</span></span>
          <span><b className="block text-[16px]">310</b><span className="text-[11.5px] text-muted">following</span></span>
        </span>
      </span>
      <span className="mt-2.5 block truncate text-[14px] font-semibold">{name}</span>
      <span className="block truncate text-[13px] text-muted">{bio}</span>
      <span className="block truncate text-[13.5px]">{arrive.bio2}</span>
      <span className="relative mt-1 block">
        <span className="inline-flex max-w-full items-center gap-1.5 text-[14px] font-semibold text-[#2f9bff]">
          <Link2 className="size-3.5 shrink-0" />
          <span className="truncate">{arrive.link}</span>
        </span>
        <span className="demo-qrframe absolute -inset-x-1.5 -inset-y-1 rounded-lg ring-[3px] ring-accent" />
        {/* a fingertip lands on the link and presses it */}
        <span className="demo-phone absolute left-16 -top-1 block size-9 rounded-full bg-ink/25 ring-2 ring-ink/40" />
      </span>
      <span className="mt-3 grid grid-cols-[1fr_1fr_36px] gap-1.5 text-center text-[13.5px] font-semibold">
        <span className="rounded-lg bg-[#0095f6] py-1.5 text-white">{arrive.follow}</span>
        <span className="rounded-lg bg-line/60 py-1.5">{arrive.message}</span>
        <span className="grid place-items-center rounded-lg bg-line/60"><ChevronDown className="size-4" /></span>
      </span>
      <span className="mt-3 hidden gap-3 lg:flex">
        {[0, 1, 2, 3].map((k) => (
          <span key={k} className="size-12 rounded-full bg-[linear-gradient(135deg,var(--accent-soft),color-mix(in_srgb,var(--accent)_45%,transparent))] ring-1 ring-line" style={{ opacity: 1 - k * 0.15 }} />
        ))}
      </span>
      <span className="mt-3 grid min-h-0 flex-1 grid-cols-3 content-start gap-0.5 overflow-hidden border-t border-line/60 pt-0.5">
        {Array.from({ length: 9 }).map((_, k) => (
          <span key={k} className="aspect-square bg-[linear-gradient(135deg,var(--accent-soft),color-mix(in_srgb,var(--accent)_45%,transparent))]" style={{ opacity: 1 - (k % 4) * 0.12 }} />
        ))}
      </span>
      {/* the app's tab bar */}
      <span className="flex shrink-0 justify-around border-t border-line/60 pt-2.5">
        <House className="size-[22px]" />
        <Search className="size-[22px] text-muted" />
        <SquarePlus className="size-[22px] text-muted" />
        <Clapperboard className="size-[22px] text-muted" />
        <User className="size-[22px] text-muted" />
      </span>
    </span>
  );
}

/** The owner's side: the calendar as the dashboard shows it, one column per person or
 *  room, and the client's booking landing in a free slot. */
function OwnerSide({ preview, labels }: { preview: NonNullable<CarouselCard["preview"]>; labels: Labels }) {
  const at = (d: number) => {
    const [h, m] = preview.nextFree.time.split(":").map(Number);
    const t = (((h * 60 + m + d) % 1440) + 1440) % 1440;
    return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
  };
  const service = preview.items[0]?.name ?? "";
  const ROW = 40; // px per hour
  const busy: [number, number][] = [[0, 0], [0, 3], [1, 1], [1, 3], [0, 5], [1, 4]]; // [column, row]
  return (
    <span className="flex min-w-0 flex-col">
      <SideLabel role={labels.ownerRole} owner icon={<Laptop className="size-[18px]" />}>
        {labels.ownerSide}
      </SideLabel>
      {/* the laptop: lid with the dashboard on its screen, and the base under it */}
      <span className="mx-auto flex w-full max-w-[860px] flex-1 flex-col">
      <span className="relative flex flex-1 flex-col rounded-t-[22px] border-[10px] border-b-0 border-[#1a1d22] bg-[#1a1d22] ring-[3px] ring-b-0 ring-ink/35">
      <span aria-hidden className="absolute -top-[5px] left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-bg/50" />
      {/* the browser on the laptop screen */}
      <span aria-hidden className="flex items-center gap-1.5 rounded-t-[12px] border border-b-0 border-line/60 bg-bg px-3 py-2">
        <span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" />
        <span className="ml-3 flex-1 truncate rounded-md bg-surface px-3 py-1 text-center text-[11px] text-muted ring-1 ring-line/60">termin.me/kalendar</span>
      </span>
      <span className="demo-owner-panel relative block flex-1 overflow-hidden border border-line/60 bg-surface p-3 min-[360px]:p-4 sm:p-5 pb-16 sm:pb-[68px]">
        {/* The title bar like the dashboard's; the email alert drops in over it, never over the grid */}
        <span className="relative block h-[48px]">
          <span className="absolute inset-0 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">{labels.yourCalendar}</span>
            <span className="flex items-center gap-1">
              <span className="grid size-6 place-items-center rounded-full border border-line/70 text-muted">
                <ChevronLeft className="size-3.5" />
              </span>
              <span className="rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-bg">{labels.today}</span>
              <span className="grid size-6 place-items-center rounded-full border border-line/70 text-muted">
                <ChevronRight className="size-3.5" />
              </span>
            </span>
          </span>
          <span className="demo-toast absolute -inset-y-1 inset-x-0 z-10 flex items-center gap-3 rounded-2xl bg-surface px-3 shadow-lift ring-1 ring-line">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-accent-ink">
              <Mail className="size-[18px]" />
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="flex items-center justify-between gap-2 text-[10.5px] font-bold uppercase tracking-[0.1em] text-muted">
                <span>Email · Termin</span>
                <span className="font-semibold normal-case tracking-normal">{labels.now}</span>
              </span>
              <span className="mt-0.5 block truncate text-[13.5px] font-semibold">{labels.newBooking}</span>
              <span className="block truncate text-[12px] leading-tight text-muted">
                {at(0)} · Ana · {service}
              </span>
            </span>
          </span>
        </span>
        <span className="mt-2 grid grid-cols-[34px_minmax(0,1fr)_minmax(0,1fr)] gap-x-1.5">
          <span className="block">
            <span className="block h-6" />
            {[-60, 0, 60, 120, 180, 240].map((d) => (
              <span key={d} className="block text-[11px] tabular-nums text-muted" style={{ height: ROW }}>
                {at(d)}
              </span>
            ))}
          </span>
          {[0, 1].map((col) => (
            <span key={col} className="block min-w-0">
              <span className="block h-6 truncate px-0.5 text-[11.5px] font-semibold text-muted">{preview.cols[col]}</span>
              <span
                className="relative block overflow-hidden rounded-xl border border-line/50 bg-[repeating-linear-gradient(to_bottom,transparent_0_39px,color-mix(in_srgb,var(--line)_70%,transparent)_39px_40px)]"
                style={{ height: ROW * 6 }}
              >
                {busy
                  .filter(([c]) => c === col)
                  .map(([, row]) => (
                    <span key={row} className="absolute inset-x-1 flex items-center rounded-lg bg-line/60 px-2 text-[11.5px] text-muted" style={{ top: row * ROW + 4, height: ROW - 8 }}>
                      {labels.busy}
                    </span>
                  ))}
                {col === 0 && (
                  // the client's booking lands here
                  <span className="absolute inset-x-1 overflow-hidden rounded-lg border border-dashed border-line" style={{ top: ROW + 4, height: ROW - 8 }}>
                    <span className="demo-slot-fill absolute inset-0 bg-accent" />
                    <span className="demo-slot-text relative flex h-full items-center px-2 text-[11.5px] font-semibold leading-tight text-accent-ink">
                      <span className="line-clamp-2">Ana · {service}</span>
                    </span>
                  </span>
                )}
              </span>
            </span>
          ))}
        </span>
        {/* the laptop's dock: the Mail icon jumps and gets a badge when the booking email lands */}
        <span aria-hidden className="absolute inset-x-0 bottom-2 flex justify-center">
          <span className="flex items-end gap-2 rounded-[20px] bg-bg/70 px-2.5 py-1.5 ring-1 ring-line/70 backdrop-blur-md">
            {["browser", "calendar", "messages", "mail", "music", "photos", "settings"].map((id) =>
              id === "mail" ? (
                <span key={id} className="demo-dockmail relative">
                  <AppTile id={id} size={40} />
                  <span className="demo-badge absolute -right-1.5 -top-1.5 grid size-[18px] place-items-center rounded-full bg-[#ff3b30] text-[11px] font-bold text-white ring-2 ring-surface">1</span>
                </span>
              ) : (
                <span key={id} className="relative">
                  <AppTile id={id} size={40} />
                  {id === "browser" && <span className="absolute -bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-ink/60" />}
                </span>
              ),
            )}
          </span>
        </span>
      </span>
      </span>
      <span aria-hidden className="relative -mx-5 block h-5 rounded-b-[24px] rounded-t-[3px] bg-gradient-to-b from-[#eceef1] to-[#8f969e] shadow-lift">
        <span className="absolute left-1/2 top-0 h-2 w-32 -translate-x-1/2 rounded-b-xl bg-black/25" />
      </span>
      </span>
    </span>
  );
}

/** Who is who: the client's label is plain, the owner's (you) is teal and lights up when the
 *  booking arrives. A small role line on top, then what happens on that side. */
function SideLabel({ role, owner, icon, children }: { role: string; owner?: boolean; icon: ReactNode; children: ReactNode }) {
  return (
    <span className="mb-3 flex justify-center">
      <span
        className={`${owner ? "demo-owner-label bg-accent-soft text-accent ring-[color-mix(in_srgb,var(--accent)_35%,transparent)]" : "bg-surface/70 text-ink ring-ink/20"} inline-flex max-w-full items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4 ring-1`}
      >
        <span className={`grid size-8 shrink-0 place-items-center rounded-full ${owner ? "bg-accent text-accent-ink" : "bg-ink/10 text-ink"}`}>{icon}</span>
        <span className="flex min-w-0 flex-col text-left leading-tight">
          <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] opacity-70">{role}</span>
          <span className="text-[13.5px] sm:text-[14.5px] font-semibold">{children}</span>
        </span>
      </span>
    </span>
  );
}
