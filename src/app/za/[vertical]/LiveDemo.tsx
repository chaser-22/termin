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
  };
};

const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const overlaps = (b: { start: string; min: number }, from: number, min: number) => mins(b.start) < from + min && from < mins(b.start) + b.min;
const placesOf = (b: LiveBooking) => (b.places ?? "0/0").split("/").map(Number) as [number, number];

/** Four times spread over the day where even the longest service fits */
function freeTimes(bookings: LiveBooking[], longest: number) {
  const from = Math.min(...bookings.map((b) => mins(b.start)));
  const to = Math.max(...bookings.map((b) => mins(b.start) + b.min));
  const free: { time: string; col: 0 | 1 }[] = [];
  for (let m = Math.ceil(from / 30) * 30; m <= to; m += 30) {
    const cols = ([0, 1] as const).filter((c) => !bookings.some((b) => b.col === c && overlaps(b, m, longest)));
    if (cols.length) free.push({ time: clock(m), col: cols[free.length % cols.length] });
  }
  if (free.length <= 4) return free;
  return [0, 1, 2, 3].map((i) => free[Math.round((i * (free.length - 1)) / 3)]);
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
  const times = useMemo(() => (classes ? [] : freeTimes(bookings, Math.max(...services.map((s) => s.min)))), [bookings, services, classes]);
  const taken = (key: string) => picks.filter((p) => p.key === key).length;
  const classList = bookings.filter((b) => b.places && placesOf(b)[0] < placesOf(b)[1]).slice(0, 3);
  const offers: Pick[] = classes
    ? classList.map((b) => ({ key: `${b.col}-${b.start}`, time: b.start, col: b.col, service: b.service }))
    : times.map((x) => ({ key: x.time, time: x.time, col: x.col, service: chosen.name }));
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

  // The calendar: one row for every time something starts or could be booked
  const rows = [...new Set([...bookings.map((b) => b.start), ...times.map((x) => x.time)])].sort();
  const cell = (time: string, col: 0 | 1) => {
    const b = bookings.find((x) => x.col === col && x.start === time);
    const mine = picks.filter((p) => p.col === col && p.time === time);
    const fresh = last && last.col === col && last.time === time;
    if (!b && !mine.length) return <span className="rounded-lg border border-dashed border-line/50" />;
    const name = b ? b.client || b.service : labels.you;
    const detail = b ? (b.places ? `${placesOf(b)[0] + mine.length}/${placesOf(b)[1]}` : b.service) : mine[0].service;
    return (
      <span
        // a new key replays the pop when a class gains a place
        key={mine.length}
        className={`flex min-w-0 items-center gap-1.5 overflow-hidden rounded-lg px-2 sm:flex-col sm:items-start sm:justify-center sm:gap-0 ${
          fresh ? "live-pop bg-accent text-accent-ink" : "bg-accent-soft"
        }`}
      >
        <span className="truncate text-[11.5px] font-bold leading-tight sm:max-w-full sm:text-[13px]">{name}</span>
        <span className={`min-w-0 truncate text-[10.5px] leading-tight sm:max-w-full sm:text-[11.5px] ${b?.places ? "shrink-0" : "hidden sm:block"} ${fresh ? "" : "text-muted"}`}>{detail}</span>
      </span>
    );
  };

  return (
    <div ref={stage} onPointerDown={() => setTouched(true)} onKeyDown={() => setTouched(true)} className="mx-auto w-full max-w-5xl">
      <p aria-live={touched ? "polite" : "off"} className="mb-5 flex justify-center px-2 text-center">
        <span key={done ? "done" : "hint"} className="live-pop inline-flex items-center gap-2 rounded-full bg-accent-soft px-4 py-2 text-[14px] font-semibold text-balance">
          {done ? <Check className="size-4 shrink-0 text-accent" /> : <span aria-hidden className="size-2 shrink-0 animate-pulse rounded-full bg-accent" />}
          {done ? labels.done : labels.hint}
        </span>
      </p>

      <div className="flex flex-col items-center lg:flex-row lg:items-end">
        {/* The owner's laptop */}
        <div className="relative order-2 mt-6 w-full min-w-0 lg:order-1 lg:mt-0 lg:flex-1">
          <p className="mb-2 text-center text-[13px] font-bold text-muted">{labels.yourView}</p>
          <div className="rounded-t-[20px] border-[7px] border-b-[12px] border-[#101414] bg-surface shadow-lift ring-1 ring-white/10 sm:border-[10px] sm:border-b-[16px]">
            <div className="flex items-center justify-between gap-2 border-b border-line/50 px-3 py-2 sm:px-4 lg:pr-12">
              <span className="truncate text-[12px] font-bold sm:text-[14px]">
                {labels.calendar} · {business.name}
              </span>
              <span className="shrink-0 rounded-full bg-ink px-2.5 py-0.5 text-[11px] font-semibold text-bg">{labels.today}</span>
            </div>
            <div className="grid grid-cols-[38px_minmax(0,1fr)_minmax(0,1fr)] gap-1 p-2 sm:grid-cols-[52px_minmax(0,1fr)_minmax(0,1fr)] sm:gap-1.5 sm:p-4 lg:pr-12">
              <span />
              {cols.map((c) => (
                <span key={c} className="truncate px-1 text-[12px] font-bold">
                  {c}
                </span>
              ))}
              {rows.map((time) => (
                <div key={time} className="col-span-3 grid h-7 grid-cols-subgrid sm:h-10">
                  <span className="self-center text-[11px] tabular-nums text-muted">{time}</span>
                  {cell(time, 0)}
                  {cell(time, 1)}
                </div>
              ))}
            </div>
          </div>
          <div aria-hidden className="-mx-2 h-3 rounded-b-2xl bg-gradient-to-b from-[#c3cac8] to-[#6d7573] sm:-mx-4 sm:h-4">
            <div className="mx-auto h-1.5 w-24 rounded-b-lg bg-[#8b9391]" />
          </div>

          {/* The email, on top of the laptop the moment the booking is made */}
          {done && last && (
            <div key={picks.length} aria-hidden className="live-toast absolute top-0 right-2 z-20 flex w-[250px] max-w-[85%] items-start gap-3 rounded-2xl border border-line/60 bg-surface p-3 shadow-lift lg:-top-3 lg:right-16">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-accent-ink">
                <Mail className="size-4" />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block text-[11px] text-muted">{labels.email}</span>
                <span className="block text-[13.5px] font-bold">{labels.newBooking}</span>
                <span className="block truncate text-[12px] text-muted">
                  {last.time} · {labels.you} · {last.service}
                </span>
              </span>
            </div>
          )}
        </div>

        {/* The client's phone */}
        <div className="relative z-10 order-1 w-[270px] max-w-full shrink-0 lg:order-2 lg:-ml-10 lg:w-[280px]">
          <p className="mb-2 text-center text-[13px] font-bold text-muted">{labels.seen}</p>
          <div className="rounded-[46px] bg-gradient-to-b from-[#2b2e2e] to-[#0c0d0d] p-2.5 shadow-lift ring-1 ring-white/15">
            <div className="relative flex h-[440px] flex-col overflow-hidden rounded-[36px] bg-bg px-3.5 pt-8 pb-4">
              <span aria-hidden className="absolute left-1/2 top-2 h-4 w-20 -translate-x-1/2 rounded-full bg-[#0c0d0d]" />
              <div className="flex items-center gap-2.5 pb-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent font-bold text-accent-ink">{business.initial}</span>
                <span className="min-w-0 leading-tight">
                  <span className="display block text-[17px]">{business.name}</span>
                  <span className="block text-[11px] text-muted">{labels.example}</span>
                </span>
              </div>

              {done && last ? (
                <div className="live-toast flex flex-1 flex-col items-center justify-center gap-2 text-center">
                  <span className="live-pop grid size-16 place-items-center rounded-full bg-accent text-accent-ink">
                    <Check className="size-8" strokeWidth={3} />
                  </span>
                  <span className="eyebrow mt-2">{labels.confirmed}</span>
                  <span className="display text-[26px] leading-tight">{labels.seeYou}</span>
                  <span className="text-[14px] text-muted">
                    {last.time} · {last.service}
                  </span>
                  <button type="button" onClick={again} className="btn-secondary btn-sm mt-4">
                    {labels.again}
                  </button>
                </div>
              ) : classes ? (
                <div className="flex flex-col gap-2">
                  <p className="text-[12px] font-bold text-muted">{labels.chooseTime}</p>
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
                        className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl border border-line/60 bg-surface p-3 text-left transition hover:border-accent active:scale-[0.98] disabled:opacity-40"
                      >
                        <span className="min-w-0">
                          <span className="block text-[13.5px] font-semibold leading-snug">{b.service}</span>
                          <span className="block text-[12px] tabular-nums text-muted">{b.start}</span>
                        </span>
                        <span className="shrink-0 text-[11.5px] font-semibold text-accent">{left === 1 ? labels.lastPlace : `${left} ${labels.placesLeft}`}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <>
                  <p className="text-[12px] font-bold text-muted">{labels.chooseService}</p>
                  <div className="mt-1.5 flex flex-col gap-1.5">
                    {services.slice(0, 3).map((s, i) => (
                      <button
                        key={s.name}
                        type="button"
                        aria-pressed={i === service}
                        onClick={() => setService(i)}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-left transition active:scale-[0.98] ${
                          i === service ? "border-accent bg-accent-soft" : "border-line/60 bg-surface"
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-semibold">{s.name}</span>
                          <span className="block text-[11px] text-muted">{s.meta}</span>
                        </span>
                        <span className="shrink-0 text-[13px] font-bold">{s.price}</span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-3 text-[12px] font-bold text-muted">{labels.chooseTime}</p>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                    {offers.map((o) => (
                      <button
                        key={o.key}
                        type="button"
                        disabled={!!taken(o.key)}
                        onClick={() => book(o)}
                        className={`h-11 cursor-pointer rounded-xl border text-[14px] font-bold tabular-nums transition hover:border-accent active:scale-95 disabled:cursor-default disabled:line-through disabled:opacity-40 ${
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
