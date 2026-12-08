"use client";

import { useEffect, useRef, useState } from "react";
import { BatteryFull, Check, Mail, Phone, Footprints, Globe, Users, Wifi } from "lucide-react";
import type { Locale } from "@/i18n/dict";
import type { DayBooking, IndustryPage } from "@/lib/industryPages";

export type DayLabels = {
  online: string;
  phone: string;
  walkIn: string;
  newBooking: string;
  service: string;
  time: string;
  save: string;
  today: string;
  tomorrow: string;
  booked: string;
  clientCancelled: string;
  reminder: string;
  reminderBody: string;
  reminderCancel: string;
  bookings: string;
  free: string;
  now: string;
};

type Day = IndustryPage["day"];

// One working day, step by step: the steps on the left (a row of chips on phones),
// the matching screen on the right. It moves on by itself every few seconds while
// in view, and stops for good once someone picks a step. Less motion: no auto-advance.
export function DayWalkthrough({ day, locale, business, labels }: { day: Day; locale: Locale; business: { name: string; initial: string }; labels: DayLabels }) {
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const chips = useRef<HTMLOListElement>(null);
  const steps = day.steps;

  // Phones: keep the current step's chip in view (only the chip row scrolls, never the page)
  useEffect(() => {
    const row = chips.current;
    const chip = row?.children[at] as HTMLElement | undefined;
    if (!row || !chip || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({ left: chip.offsetLeft - 20, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [at]);

  useEffect(() => {
    const el = root.current;
    if (!el || !auto || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    const timer = setInterval(() => {
      if (visible && !document.hidden) setAt((i) => (i + 1) % steps.length);
    }, 6000);
    return () => {
      io.disconnect();
      clearInterval(timer);
    };
  }, [auto, steps.length]);

  const pick = (i: number) => {
    setAuto(false);
    setAt(i);
  };
  const step = steps[at];

  return (
    <div ref={root} className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
      {/* Steps: chips that scroll sideways on phones, a list on desktop */}
      <ol ref={chips} className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
        {steps.map((s, i) => (
          <li key={s.time} className="shrink-0 lg:flex lg:flex-1 lg:shrink">
            <button
              type="button"
              onClick={() => pick(i)}
              aria-current={i === at ? "step" : undefined}
              className={`relative flex w-full items-start gap-3 overflow-hidden lg:grid lg:grid-cols-[auto_1fr] lg:content-center rounded-2xl border px-3.5 py-2.5 text-left transition cursor-pointer lg:px-4 lg:py-3.5 ${
                i === at ? "border-[color-mix(in_srgb,var(--accent)_45%,transparent)] bg-surface shadow-soft" : "border-line/50 hover:border-line hover:bg-surface/50"
              }`}
            >
              <span className={`mt-px shrink-0 rounded-lg px-2 py-0.5 text-[12.5px] font-semibold tabular-nums ${i === at ? "bg-accent text-accent-ink" : "bg-ink/8 text-muted"}`}>{s.time}</span>
              <span className="min-w-0">
                <span className={`block whitespace-nowrap text-[14.5px] font-semibold leading-snug lg:whitespace-normal lg:text-[15.5px] ${i === at ? "" : "text-muted"}`}>{s.title[locale]}</span>
                {/* the explanation sits in the list on desktop, under the screen on phones */}
                <span className={`hidden text-[14px] leading-relaxed text-muted ${i === at ? "lg:mt-1 lg:block" : ""}`}>{s.body[locale]}</span>
              </span>
              {i === at && auto && <span key={at} aria-hidden className="day-progress absolute inset-x-0 bottom-0 h-0.5 origin-left bg-accent" />}
            </button>
          </li>
        ))}
      </ol>

      <div className="min-w-0">
        <div key={at} className="day-screen relative grid min-h-[480px] place-items-center overflow-hidden rounded-[28px] border border-line/60 bg-[color-mix(in_srgb,var(--surface)_55%,transparent)] p-4 sm:min-h-[560px] sm:p-6 lg:min-h-[660px] lg:p-8">
          <div aria-hidden className="pointer-events-none absolute inset-0 opacity-20" style={{ background: "radial-gradient(70% 60% at 50% 0%, var(--accent), transparent 70%)" }} />
          <Screen screen={step.screen} day={day} locale={locale} business={business} labels={labels} />
        </div>
        <p className="mt-3 text-[15px] leading-relaxed text-muted lg:hidden">{step.body[locale]}</p>
      </div>
    </div>
  );
}

function Screen({ screen, day, locale, business, labels }: { screen: Day["steps"][number]["screen"]; day: Day; locale: Locale; business: { name: string; initial: string }; labels: DayLabels }) {
  const online = day.bookings[day.online.at];
  const cancelled = day.bookings[day.cancelled.at];
  if (screen === "booked") {
    return (
      <div className="relative flex w-full items-center justify-center gap-10 xl:gap-16">
      <PhoneFrame clock="23:14">
        <span className="mt-6 grid place-items-center size-12 rounded-full bg-accent text-accent-ink display text-[22px]">{business.initial}</span>
        <span className="mt-2 text-[15px] font-semibold">{business.name}</span>
        <span className="mt-8 grid place-items-center size-16 rounded-full bg-accent text-accent-ink shadow-[0_0_0_10px_color-mix(in_srgb,var(--accent)_18%,transparent)]">
          <Check className="size-8" strokeWidth={3} />
        </span>
        <span className="mt-6 display text-[22px] font-semibold">{labels.booked}</span>
        <span className="mt-4 w-full rounded-2xl border border-line/60 bg-surface p-3.5 text-left text-[14px] leading-relaxed">
          <span className="block font-semibold">{labels.tomorrow} · {online.start}</span>
          <span className="block text-muted">{online.service[locale]}</span>
          <span className="block text-muted">{day.withCol[locale][online.col]}</span>
        </span>
      </PhoneFrame>
        {/* what reaches the owner at the same moment (wide screens have room for it) */}
        <div className="hidden w-full max-w-[380px] items-start gap-3 rounded-2xl border border-line/70 bg-surface p-4 text-left shadow-lift xl:flex">
          <span className="grid shrink-0 place-items-center size-10 rounded-xl bg-accent text-accent-ink">
            <Mail className="size-5" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block text-[12px] text-muted">Email · Termin · {labels.now}</span>
            <span className="mt-1 block text-[16px] font-semibold">{labels.newBooking}</span>
            <span className="mt-1 block text-[14px] text-muted">
              {online.start} · {day.online.who} · {online.service[locale]}
            </span>
          </span>
        </div>
      </div>
    );
  }
  if (screen === "reminder") {
    return (
      <PhoneFrame clock="17:00">
        <span className="mt-5 flex w-full items-center gap-2 border-b border-line/50 pb-3 text-left">
          <span className="grid shrink-0 place-items-center size-9 rounded-full bg-accent text-accent-ink display text-[16px]">{business.initial}</span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[13.5px] font-semibold">{business.name}</span>
            <span className="block text-[12px] text-muted">Email · {labels.now}</span>
          </span>
        </span>
        <span className="mt-4 w-full text-left">
          <span className="block display text-[20px] font-semibold">{labels.reminder}</span>
          <span className="mt-1 block text-[14px] text-muted">{labels.reminderBody}</span>
          <span className="mt-3 block rounded-2xl border border-line/60 bg-surface p-3.5 text-[14px] leading-relaxed">
            <span className="block font-semibold">{labels.tomorrow} · {day.reminder.time}</span>
            <span className="block text-muted">{day.reminder.service[locale]}</span>
            <span className="block text-muted">{day.withCol[locale][day.reminder.col]}</span>
          </span>
          <span className="mt-3 block text-[12.5px] leading-snug text-muted">{labels.reminderCancel}</span>
          <span className="mt-1.5 block truncate text-[12.5px] text-accent underline">termin.me/booking/…</span>
        </span>
      </PhoneFrame>
    );
  }
  // The owner's calendar, in four states
  const bookings: (DayBooking & { mark?: "new" | "freed" })[] = day.bookings.map((b) => b);
  if (screen === "walkin" || screen === "break" || screen === "cancel") {
    const added = { ...day.walkIn, mark: screen === "walkin" ? ("new" as const) : undefined };
    if (added.replaces !== undefined) bookings[added.replaces] = added;
    else bookings.push(added);
  }
  if (screen === "calendar") bookings[day.online.at] = { ...bookings[day.online.at], mark: "new" };
  if (screen === "cancel") {
    // a cancelled appointment frees its time; a class just has one place back
    const { at, places } = day.cancelled;
    bookings[at] = places ? { ...bookings[at], places, mark: "new" } : { ...bookings[at], mark: "freed" };
  }
  // the real dashboard counts people, so a class counts everyone signed up
  const count = bookings.reduce((n, b) => n + (b.mark === "freed" ? 0 : b.places ? parseInt(b.places, 10) : 1), 0);
  return (
    <div className="relative w-full">
      <Calendar day={day} bookings={bookings} breaks={screen === "break"} labels={labels} locale={locale} count={count} />
      {screen === "walkin" && (
        <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-line/70 bg-surface p-4 shadow-lift sm:inset-x-auto sm:right-4 sm:w-[300px]">
          <span className="block font-semibold">{labels.newBooking}</span>
          <span className="mt-3 flex gap-1.5 text-[12.5px] font-semibold">
            {(["walkin", "phone"] as const).map((src) => (
              <span key={src} className={`rounded-full px-2.5 py-1 ${day.walkIn.source === src ? "bg-accent text-accent-ink" : "border border-line/70 text-muted"}`}>
                {src === "walkin" ? labels.walkIn : labels.phone}
              </span>
            ))}
          </span>
          <span className="mt-3 grid grid-cols-2 gap-2 text-[12.5px]">
            <Field label={labels.service} value={day.walkIn.service[locale]} />
            <Field label={labels.time} value={`${day.walkIn.start} · ${day.cols[locale][day.walkIn.col]}`} />
          </span>
          <span className="mt-3 flex h-9 items-center justify-center rounded-full bg-accent text-[14px] font-semibold text-accent-ink">{labels.save}</span>
        </div>
      )}
      {screen === "cancel" && (
        <div className="absolute inset-x-3 top-14 flex items-start gap-3 rounded-2xl border border-line/70 bg-surface p-3.5 shadow-lift sm:inset-x-auto sm:right-4 sm:w-[320px]">
          <span className="grid shrink-0 place-items-center size-9 rounded-xl bg-accent text-accent-ink">
            <Mail className="size-4" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block text-[12px] text-muted">Email · Termin · {labels.now}</span>
            <span className="mt-1 block text-[14px] font-semibold">{labels.clientCancelled}</span>
            <span className="mt-0.5 block truncate text-[13px] text-muted">
              {cancelled.start} · {day.cancelled.who} · {cancelled.service[locale]}
            </span>
          </span>
        </div>
      )}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <span className="block rounded-xl border border-line/60 px-2.5 py-1.5">
      <span className="block text-[11px] text-muted">{label}</span>
      <span className="block truncate font-medium">{value}</span>
    </span>
  );
}

const mins = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

const SOURCE_ICON = { online: Globe, phone: Phone, walkin: Footprints };

function Calendar({ day, bookings, breaks, labels, locale, count }: { day: Day; bookings: (DayBooking & { mark?: "new" | "freed" })[]; breaks: boolean; labels: DayLabels; locale: Locale; count: number }) {
  const [from, to] = day.hours;
  const hours = Array.from({ length: to - from }, (_, i) => `${String(from + i).padStart(2, "0")}:00`);
  const pos = (start: string, min: number) => ({ top: `${((mins(start) - from * 60) / (hours.length * 60)) * 100}%`, height: `${(min / (hours.length * 60)) * 100}%` });
  const sourceLabel = { online: labels.online, phone: labels.phone, walkin: labels.walkIn };
  return (
    <div className="rounded-2xl border-[8px] border-[#1a1d22] bg-bg shadow-lift">
      <div className="flex items-center justify-between gap-2 border-b border-line/50 px-3 py-2.5 sm:px-4">
        <span className="flex items-center gap-2">
          <span className="rounded-full bg-ink px-2.5 py-0.5 text-[12px] font-semibold text-bg">{labels.today}</span>
          <span className="text-[12.5px] text-muted tabular-nums">
            {count} {labels.bookings}
          </span>
        </span>
        <span aria-hidden className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
        </span>
      </div>
      <div className="grid grid-cols-[38px_1fr_1fr] gap-x-1.5 px-2 pt-2 text-[11.5px] font-semibold text-muted sm:grid-cols-[44px_1fr_1fr] sm:px-3">
        <span />
        <span className="truncate px-1">{day.cols[locale][0]}</span>
        <span className="truncate px-1">{day.cols[locale][1]}</span>
      </div>
      <div className="relative mx-2 mb-2 mt-1 grid h-[420px] grid-cols-[38px_1fr_1fr] gap-x-1.5 sm:mx-3 sm:mb-3 sm:h-[460px] lg:h-[540px] sm:grid-cols-[44px_1fr_1fr]">
        {/* hour lines */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {hours.map((h, i) => (
            <span key={h} className="absolute inset-x-0 flex items-start border-t border-line/35" style={{ top: `${(i / hours.length) * 100}%` }}>
              <span className="-mt-px w-[38px] pt-0.5 text-[10.5px] tabular-nums text-muted sm:w-[44px]">{h}</span>
            </span>
          ))}
        </div>
        <span />
        {[0, 1].map((col) => (
          <div key={col} className="relative">
            {breaks &&
              day.breaks
                .filter((b) => b.col === col)
                .map((b) => (
                  <span
                    key={b.start}
                    className="absolute inset-x-0 grid place-items-center rounded-lg border border-dashed border-[color-mix(in_srgb,var(--accent)_55%,transparent)] bg-[repeating-linear-gradient(135deg,color-mix(in_srgb,var(--accent)_16%,transparent)_0_6px,transparent_6px_12px)] text-[11.5px] font-semibold text-accent"
                    style={pos(b.start, mins(b.end) - mins(b.start))}
                  >
                    {day.breakLabel[locale]}
                  </span>
                ))}
            {bookings
              .filter((b) => b.col === col)
              .map((b) => {
                const Icon = b.places ? Users : SOURCE_ICON[b.source];
                if (b.mark === "freed")
                  return (
                    <span key={b.start} className="absolute inset-x-0 flex items-center justify-center rounded-lg border border-dashed border-line text-[11.5px] font-semibold text-muted" style={pos(b.start, b.min)}>
                      {labels.free}
                      <span className="hidden sm:inline">&nbsp;· {b.start}</span>
                    </span>
                  );
                return (
                  <span
                    key={b.start}
                    className={`absolute inset-x-0 overflow-hidden rounded-lg px-1.5 ${b.min < 30 ? "py-px" : "py-px sm:py-1"} text-[11px] leading-tight sm:px-2 sm:text-[11.5px] ${
                      b.mark === "new"
                        ? "bg-accent text-accent-ink shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_30%,transparent)]"
                        : "bg-[color-mix(in_srgb,var(--accent)_16%,var(--surface))]"
                    }`}
                    style={pos(b.start, b.min)}
                    title={b.places ? undefined : sourceLabel[b.source]}
                  >
                    <span className="flex items-center gap-1 font-semibold">
                      {/* phones have no room for it; the hour column says when */}
                      <span className="hidden tabular-nums sm:inline">{b.start}</span>
                      <span className="truncate">{b.places ? b.service[locale] : b.client || labels.walkIn}</span>
                      {b.places && <span className="shrink-0 tabular-nums"><span className="hidden sm:inline">· </span>{b.places}</span>}
                      {!b.places && b.min < 45 && <span className="hidden truncate font-normal opacity-70 xl:inline">· {b.service[locale]}</span>}
                      <Icon className="ml-auto hidden size-3 shrink-0 opacity-70 sm:block" aria-label={b.places ? undefined : sourceLabel[b.source]} />
                    </span>
                    {!b.places && b.min >= 45 && <span className={`block truncate ${b.mark === "new" ? "opacity-85" : "text-muted"}`}>{b.service[locale]}</span>}
                  </span>
                );
              })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** A small phone for the client's side of the day */
function PhoneFrame({ clock, children }: { clock: string; children: React.ReactNode }) {
  return (
    <div className="relative flex h-[440px] w-[260px] shrink-0 flex-col lg:h-[540px] lg:w-[300px] items-center overflow-hidden rounded-[42px] border-[9px] border-[#1a1d22] bg-bg px-4 pb-6 pt-8 text-center shadow-lift ring-[3px] ring-ink/30">
      <span aria-hidden className="absolute inset-x-5 top-2 flex items-center justify-between text-[11px] font-semibold tabular-nums">
        <span>{clock}</span>
        <span className="flex items-center gap-1">
          <Wifi className="size-3" />
          <BatteryFull className="size-4" />
        </span>
      </span>
      <span aria-hidden className="absolute left-1/2 top-1.5 h-4 w-16 -translate-x-1/2 rounded-full bg-[#1a1d22]" />
      <span aria-hidden className="absolute bottom-2 left-1/2 h-1 w-20 -translate-x-1/2 rounded-full bg-ink/40" />
      {children}
    </div>
  );
}
