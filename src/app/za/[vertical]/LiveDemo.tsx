"use client";

// The top of an industry page: book on the client's phone and watch it land in the
// owner's calendar, with the email that tells them. It is an example, nothing is saved.
// It plays itself until the visitor touches it.
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Mail } from "lucide-react";

export type LiveBooking = { col: 0 | 1; start: string; min: number; client: string; service: string; places?: string };
export type LiveService = { name: string; min: number; meta: string; price?: string };

export type LiveProps = {
  business: { name: string; initial: string };
  cols: [string, string];
  bookings: LiveBooking[];
  services: LiveService[];
  /** Classes are joined, not given a time */
  classes: boolean;
  labels: {
    seen: string;
    yourView: string;
    calendar: string;
    today: string;
    hint: string;
    done: string;
    you: string;
    example: string;
    chooseService: string;
    chooseTime: string;
    placesLeft: string;
    lastPlace: string;
    seeYou: string;
    confirmed: string;
    again: string;
    email: string;
    newBooking: string;
    free: string;
  };
};

const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const overlaps = (b: { start: string; min: number }, from: number, min: number) => mins(b.start) < from + min && from < mins(b.start) + b.min;
const placesOf = (b: LiveBooking) => (b.places ?? "0/0").split("/").map(Number) as [number, number];

/** `n` items spread evenly from the first to the last */
function spread<T>(list: T[], n: number) {
  if (list.length <= n) return list;
  return Array.from({ length: Math.max(n, 0) }, (_, i) => list[Math.round((i * (list.length - 1)) / Math.max(n - 1, 1))]);
}

/** What the calendar shows: a few times of the day, big enough to read, up to four of them
 *  with room for a new booking, even of the longest service */
function dayPlan(bookings: LiveBooking[], longest: number) {
  const starts = [...new Set(bookings.map((b) => mins(b.start)))].sort((a, b) => a - b);
  const room: { m: number; col: 0 | 1 }[] = [];
  const offer = (m: number) => {
    const cols = ([0, 1] as const).filter(
      (c) => !bookings.some((b) => b.col === c && overlaps(b, m, longest)) && !room.some((r) => r.col === c && Math.abs(r.m - m) < longest),
    );
    if (cols.length && !room.some((r) => r.m === m)) room.push({ m, col: cols[room.length % cols.length] });
  };
  starts.forEach(offer);
  // a full day: look between the bookings too
  for (let m = Math.ceil(starts[0] / 30) * 30; room.length < 4 && m <= starts[starts.length - 1] + 120; m += 30) offer(m);
  const open = spread(room.sort((a, b) => a.m - b.m), 4);
  const rest = starts.filter((m) => !open.some((o) => o.m === m));
  return {
    times: open.map((o) => ({ time: clock(o.m), col: o.col })),
    rows: [...open.map((o) => o.m), ...spread(rest, 6 - open.length)].sort((a, b) => a - b).map(clock),
  };
}

/** What the visitor (or the autoplay) just booked: a free time, or a place in a class */
type Pick = { key: string; time: string; col: 0 | 1; service: string };

export function LiveDemo({ business, cols, bookings, services, classes, labels }: LiveProps) {
  const [picks, setPicks] = useState<Pick[]>([]);
  const [service, setService] = useState(0);
  const [done, setDone] = useState(false);
  const [touched, setTouched] = useState(false);
  const [visible, setVisible] = useState(false);
  const stage = useRef<HTMLDivElement>(null);

  const chosen = services[service];
  const day = useMemo(
    () =>
      classes
        ? { times: [], rows: [...new Set(bookings.map((b) => b.start))].sort().slice(0, 6) }
        : dayPlan(bookings, Math.max(...services.map((s) => s.min))),
    [bookings, services, classes],
  );
  const taken = (key: string) => picks.filter((p) => p.key === key).length;
  const classList = bookings.filter((b) => b.places && placesOf(b)[0] < placesOf(b)[1]).slice(0, 3);
  const offers: Pick[] = classes
    ? classList.map((b) => ({ key: `${b.col}-${b.start}`, time: b.start, col: b.col, service: b.service }))
    : day.times.map((x) => ({ key: x.time, time: x.time, col: x.col, service: chosen.name }));
  const open = offers.filter((o) => !taken(o.key));
  const last = picks[picks.length - 1];

  const book = (o: Pick) => {
    setPicks((p) => [...p, o]);
    setDone(true);
  };
  const again = () => {
    // once every time is used, the example starts over
    if (!open.length) setPicks([]);
    setDone(false);
  };

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const watch = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  // Shows how it works on its own: book, admire, clear, again
  const next = open[0];
  useEffect(() => {
    if (touched || !visible || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(
      () => {
        if (done) {
          if (picks.length >= 2) setPicks([]);
          setDone(false);
        } else if (next) book(next);
      },
      done ? 4200 : 2600,
    );
    return () => clearTimeout(timer);
  });

  const cell = (time: string, col: 0 | 1) => {
    // one that started earlier is named here too, if its own start has no row
    const b =
      bookings.find((x) => x.col === col && x.start === time) ??
      bookings.find((x) => x.col === col && !day.rows.includes(x.start) && overlaps(x, mins(time), 30));
    const mine = picks.filter((p) => p.col === col && p.time === time);
    const fresh = last && last.col === col && last.time === time;
    if (!b && !mine.length) {
      // still busy with something that started earlier, or really free
      return bookings.some((x) => x.col === col && overlaps(x, mins(time), 30)) ? (
        <span className="rounded-xl bg-accent-soft opacity-50" />
      ) : (
        <span className="flex items-center justify-center rounded-xl border-2 border-dashed border-line text-[14px] text-muted">{labels.free}</span>
      );
    }
    const name = b ? b.client || b.service : labels.you;
    const detail = b ? (b.start !== time ? `${b.start} · ${b.service}` : b.places ? `${placesOf(b)[0] + mine.length}/${placesOf(b)[1]}` : b.service) : mine[0].service;
    return (
      <span
        // a new key replays the pop when a class gains a place
        key={mine.length}
        className={`flex min-w-0 flex-col justify-center overflow-hidden rounded-xl border-l-4 border-accent px-2 sm:px-3.5 ${
          fresh ? "live-pop bg-accent text-accent-ink ring-4 ring-accent/35" : "bg-accent-soft"
        }`}
      >
        <span className={`text-[14px] font-bold leading-tight sm:text-[17px] ${b?.places ? "truncate" : "line-clamp-2"}`}>{name}</span>
        <span className={`truncate text-[14px] leading-tight ${b?.places ? "" : "hidden sm:block"} ${fresh ? "" : "text-muted"}`}>{detail}</span>
      </span>
    );
  };

  return (
    <div ref={stage} onPointerDown={() => setTouched(true)} onKeyDown={() => setTouched(true)} className="mx-auto w-full">
      <p aria-live={touched ? "polite" : "off"} className="mb-5 flex justify-center px-2 text-center">
        <span key={done ? "done" : "hint"} className="live-pop inline-flex items-center gap-2 rounded-full bg-accent-soft px-5 py-2.5 text-[16px] sm:text-[18px] font-semibold text-balance">
          {done ? <Check className="size-4 shrink-0 text-accent" /> : <span aria-hidden className="size-2 shrink-0 animate-pulse rounded-full bg-accent" />}
          {done ? labels.done : labels.hint}
        </span>
      </p>

      <div className="flex flex-col items-center lg:flex-row lg:items-end lg:justify-center">
        {/* The owner's laptop */}
        <div className="relative order-2 mt-8 w-full min-w-0 lg:order-1 lg:mt-0 lg:max-w-[920px] lg:flex-1">
          <p className="mb-3 text-center text-[16px] font-bold text-muted lg:pl-3 lg:text-left">{labels.yourView}</p>
          <div className="rounded-t-[24px] border-[8px] border-b-[14px] border-[#101414] bg-surface shadow-lift ring-1 ring-white/10 sm:border-[12px] sm:border-b-[20px]">
            <div className="flex items-center gap-3 border-b border-line/50 px-3 py-3 sm:px-5 lg:pr-14">
              <span className="truncate text-[15px] font-bold sm:text-[19px]">
                {labels.calendar} · {business.name}
              </span>
              <span className="shrink-0 rounded-full bg-ink px-3 py-1 text-[14px] font-semibold text-bg">{labels.today}</span>
            </div>
            <div className="grid grid-cols-[44px_minmax(0,1fr)_minmax(0,1fr)] gap-1.5 p-2 sm:grid-cols-[66px_minmax(0,1fr)_minmax(0,1fr)] sm:gap-2.5 sm:p-5 lg:pr-14">
              <span />
              {cols.map((c) => (
                <span key={c} className="truncate px-1 text-[15px] font-bold sm:text-[17px]">
                  {c}
                </span>
              ))}
              {day.rows.map((time) => (
                <div key={time} className="col-span-3 grid h-14 grid-cols-subgrid sm:h-16">
                  <span className="self-center text-[14px] font-semibold tabular-nums text-muted sm:text-[16px]">{time}</span>
                  {cell(time, 0)}
                  {cell(time, 1)}
                </div>
              ))}
            </div>
          </div>
          <div aria-hidden className="-mx-2 h-4 rounded-b-2xl bg-gradient-to-b from-[#c3cac8] to-[#6d7573] sm:-mx-4 sm:h-6">
            <div className="mx-auto h-2 w-32 rounded-b-lg bg-[#8b9391]" />
          </div>

          {/* The email, on top of the laptop the moment the booking is made */}
          {done && last && (
            <div key={picks.length} aria-hidden className="live-toast absolute -top-1 right-1 z-20 flex w-[350px] max-w-[96%] items-start gap-3 rounded-2xl border-2 border-accent bg-surface p-4 shadow-lift lg:-top-5 lg:right-20">
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent text-accent-ink">
                <Mail className="size-6" />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block text-[14px] text-muted">{labels.email}</span>
                <span className="block text-[18px] font-bold">{labels.newBooking}</span>
                <span className="block text-[15px] text-muted">
                  {last.time} · {labels.you} · {last.service}
                </span>
              </span>
            </div>
          )}
        </div>

        {/* The client's phone */}
        <div className="relative z-10 order-1 w-full max-w-[360px] shrink-0 lg:order-2 lg:-ml-10 lg:w-[340px]">
          <p className="mb-3 text-center text-[16px] font-bold text-muted">{labels.seen}</p>
          <div className="rounded-[54px] bg-gradient-to-b from-[#2b2e2e] to-[#0c0d0d] p-2.5 shadow-lift ring-1 ring-white/15">
            <div className="relative flex h-[580px] flex-col overflow-hidden rounded-[44px] bg-bg px-4 pt-11 pb-5 lg:h-[630px]">
              <span aria-hidden className="absolute left-1/2 top-2.5 h-6 w-28 -translate-x-1/2 rounded-full bg-[#0c0d0d]" />
              <div className="flex items-center gap-3 pb-4">
                <span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-accent text-[20px] font-bold text-accent-ink">{business.initial}</span>
                <span className="min-w-0 leading-tight">
                  <span className="display block text-[21px]">{business.name}</span>
                  <span className="block text-[14px] text-muted">{labels.example}</span>
                </span>
              </div>

              {done && last ? (
                <div className="live-toast flex flex-1 flex-col items-center justify-center gap-2 text-center">
                  <span className="live-pop grid size-24 place-items-center rounded-full bg-accent text-accent-ink">
                    <Check className="size-12" strokeWidth={3} />
                  </span>
                  <span className="eyebrow mt-3 text-[14px]">{labels.confirmed}</span>
                  <span className="display text-[36px] leading-tight">{labels.seeYou}</span>
                  <span className="text-[17px] text-muted">
                    {last.time} · {last.service}
                  </span>
                  <button type="button" onClick={again} className="btn-secondary mt-5 h-12 px-6 text-[16px]">
                    {labels.again}
                  </button>
                  {/* stacked on a phone, the calendar is below */}
                  <span className="mt-3 text-[15px] font-semibold text-accent lg:hidden">{labels.done} ↓</span>
                </div>
              ) : classes ? (
                <div className="flex flex-col gap-2">
                  <p className="text-[15px] font-bold text-muted">{labels.chooseTime}</p>
                  {classList.map((b) => {
                    const key = `${b.col}-${b.start}`;
                    const [full, size] = placesOf(b);
                    const left = size - full - taken(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={left <= 0}
                        onClick={() => book({ key, time: b.start, col: b.col, service: b.service })}
                        className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl border border-line/60 bg-surface p-4 text-left transition hover:border-accent active:scale-[0.98] disabled:opacity-40"
                      >
                        <span className="min-w-0">
                          <span className="block text-[17px] font-semibold leading-snug">{b.service}</span>
                          <span className="block text-[15px] tabular-nums text-muted">{b.start}</span>
                        </span>
                        <span className="shrink-0 text-[14px] font-semibold text-accent">{left === 1 ? labels.lastPlace : `${left} ${labels.placesLeft}`}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <>
                  <p className="text-[15px] font-bold text-muted">{labels.chooseService}</p>
                  <div className="mt-2 flex flex-col gap-2">
                    {services.slice(0, 3).map((s, i) => (
                      <button
                        key={s.name}
                        type="button"
                        aria-pressed={i === service}
                        onClick={() => setService(i)}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-left transition active:scale-[0.98] ${
                          i === service ? "border-accent bg-accent-soft" : "border-line/60 bg-surface"
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[16px] font-semibold">{s.name}</span>
                          <span className="block text-[14px] text-muted">{s.meta}</span>
                        </span>
                        <span className="shrink-0 text-[17px] font-bold">{s.price}</span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-4 text-[15px] font-bold text-muted">{labels.chooseTime}</p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {offers.map((o) => (
                      <button
                        key={o.key}
                        type="button"
                        disabled={!!taken(o.key)}
                        onClick={() => book(o)}
                        className={`h-14 cursor-pointer rounded-2xl border-2 text-[19px] font-bold tabular-nums transition hover:border-accent active:scale-95 disabled:cursor-default disabled:line-through disabled:opacity-40 ${
                          !touched && o.key === next?.key ? "live-ring border-accent" : "border-line/60 bg-surface"
                        }`}
                      >
                        {o.time}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
