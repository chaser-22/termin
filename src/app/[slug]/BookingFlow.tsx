"use client";

import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Clock, Plus, RotateCcw, Sparkles, Users, X } from "lucide-react";
import { bookAppointment, rescheduleAppointment } from "@/app/actions";
import type { Reschedule } from "./page";
import { PreviewContext } from "./preview";
import type { Dict } from "@/i18n/dict";
import { Odometer } from "@/components/Odometer";
import { formatDuration, formatPrice } from "@/lib/format";
import { combineServices, MAX_SERVICES } from "@/lib/services";

type ServiceOption = { id: string; name: string; durationMinutes: number; priceCents: number | null; capacity: number; scheduled: boolean; staffIds: string[] };
type StaffOption = { id: string; name: string; kind: "person" | "resource"; weekdays: number[] };
type DayOption = { key: string; weekday: number; day: number; month: number };
type T = Pick<Dict, "book" | "common" | "weekdaysShort" | "months">;
type FirstFree = { serviceId: string; iso: string; day: string; time: string };

type Props = {
  slug: string;
  timeZone: string;
  today: string;
  tomorrow: string;
  firstFree: FirstFree | null;
  services: ServiceOption[];
  staff: StaffOption[];
  days: DayOption[];
  /** A client moving their booking: service fixed, no details to fill in */
  reschedule?: Reschedule;
  t: T;
};

// Free times are fetched two weeks at a time
const CHUNK_DAYS = 14;
const NONE: string[] = [];

// ------------------------------------------------------------ remembered on this device

type Details = { name: string; phone: string; email: string };
type LastBooking = { serviceId: string; extraIds?: string[]; staffId: string | null };
const DETAILS_KEY = "termin:details";
const lastKey = (slug: string) => `termin:last:${slug}`;

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeStorage(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
function parse<V>(raw: string | null): V | null {
  try {
    return raw ? (JSON.parse(raw) as V) : null;
  } catch {
    return null;
  }
}
const noSubscribe = () => () => {};
/** Reads a stored value after hydration (null on the server and first render). */
function useStored(key: string): string | null {
  return useSyncExternalStore(noSubscribe, () => readStorage(key), () => null);
}

function loadDetails(): Details {
  return { name: "", phone: "", email: "", ...parse<Details>(readStorage(DETAILS_KEY)) };
}

// Stable ref callback: scrolls once when the element mounts, not on every render
function scrollIntoViewOnMount(el: HTMLElement | null) {
  el?.scrollIntoView({ behavior: "smooth", block: "start" });
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

// ------------------------------------------------------------ several services in one visit

/** Who can do every one of these (a service with no one named is done by all). */
const whoDoes = (staff: StaffOption[], list: ServiceOption[]) => staff.filter((s) => list.every((x) => !x.staffIds.length || x.staffIds.includes(s.id)));

/** Classes run at their own times, so they can't share a visit. */
const alone = (s: ServiceOption) => s.capacity > 1 || s.scheduled;

/** What could be added to this visit: someone has to be able to do it all. */
function addableTo(visit: ServiceOption[], services: ServiceOption[], staff: StaffOption[]) {
  if (!visit.length || visit.length >= MAX_SERVICES || visit.some(alone)) return [];
  return services.filter((s) => !visit.includes(s) && !alone(s) && whoDoes(staff, [...visit, s]).length > 0);
}

/** The visit for these ids, leaving out whatever can no longer be added. */
function visitOf(ids: string[], services: ServiceOption[], staff: StaffOption[]) {
  const first = services.find((s) => s.id === ids[0]);
  let visit = first ? [first] : [];
  for (const id of ids.slice(1)) {
    const next = addableTo(visit, services, staff).find((s) => s.id === id);
    if (next) visit = [...visit, next];
  }
  return visit;
}

// ------------------------------------------------------------ flow

export function BookingFlow({ slug, timeZone, today, tomorrow, firstFree, services, staff: allStaff, days, reschedule, t }: Props) {
  const [serviceId, setServiceId] = useState<string | null>(reschedule?.serviceId ?? (services.length === 1 ? services[0].id : null));
  // Services after the first, and whether the list to add one is open
  const [extraIds, setExtraIds] = useState<string[]>(reschedule?.extraServiceIds ?? []);
  const [adding, setAdding] = useState(false);
  const [staffId, setStaffId] = useState<string>(reschedule?.staffId ?? (allStaff.length === 1 ? allStaff[0].id : "any"));
  // Moving a booking starts on its current day
  const [pickedDate, setPickedDate] = useState<string | null>(reschedule?.date ?? null);
  // Free times keyed by service|staff|chunk start, each a map of day → ISO starts
  const [cache, setCache] = useState<Record<string, Record<string, string[]>>>({});
  // Places left per start (ISO), for classes
  const [left, setLeft] = useState<Record<string, number>>({});
  const [selection, setSelection] = useState<{ key: string; slot: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dayStrip = useRef<HTMLDivElement>(null);
  // Next keeps a page you leave alive, so Back after booking would show the filled
  // form again. Once booked, start over as the page is hidden.
  const booked = useRef(false);
  useLayoutEffect(
    () => () => {
      if (!booked.current) return;
      booked.current = false;
      setSelection(null);
      setServiceId(reschedule?.serviceId ?? (services.length === 1 ? services[0].id : null));
      setExtraIds(reschedule?.extraServiceIds ?? []);
      setAdding(false);
      setPickedDate(reschedule?.date ?? null);
      setCache({});
      setLeft({});
    },
    [reschedule, services],
  );

  // What the visit includes, and the same treated as one longer service
  const visit = useMemo(
    () => [serviceId, ...extraIds].flatMap((id) => services.find((s) => s.id === id) ?? []),
    [serviceId, extraIds, services],
  );
  const service = useMemo(() => (visit.length ? combineServices(visit) : null), [visit]);
  const visitKey = visit.map((s) => s.id).join(",");
  // Only the people/resources that do everything chosen
  const staff = useMemo(() => whoDoes(allStaff, visit), [visit, allStaff]);
  const addable = reschedule ? [] : addableTo(visit, services, allStaff);
  const byResource = staff.length > 0 && staff.every((s) => s.kind === "resource");
  const chosenStaff = staff.find((s) => s.id === staffId) ?? null;

  const savedName = parse<Details>(useStored(DETAILS_KEY))?.name?.split(" ")[0] ?? "";
  const last = parse<LastBooking>(useStored(lastKey(slug)));
  const lastVisit = last ? visitOf([last.serviceId, ...(last.extraIds ?? [])], services, allStaff) : [];
  const lastStaff = last?.staffId ? whoDoes(allStaff, lastVisit).find((s) => s.id === last.staffId) : undefined;

  /** Adds or takes away a service; the chosen person has to still be able to do it all. */
  function changeExtras(ids: string[]) {
    setExtraIds(ids);
    setAdding(false);
    setError(null);
    const who = whoDoes(allStaff, services.filter((s) => s.id === serviceId || ids.includes(s.id)));
    if (staffId !== "any" && !who.some((s) => s.id === staffId)) setStaffId(who.length === 1 ? who[0].id : "any");
  }
  /** Starts the choice of services over, or from one already picked. */
  function chooseVisit(ids: string[]) {
    setServiceId(ids[0] ?? null);
    setExtraIds(ids.slice(1));
    setAdding(false);
  }

  const openDays = useMemo(() => {
    const open = new Set<number>();
    for (const s of staff) if (staffId === "any" || s.id === staffId) s.weekdays.forEach((w) => open.add(w));
    return days.filter((d) => open.has(d.weekday));
  }, [staff, staffId, days]);

  const chunkStartOf = (date: string) => {
    const i = days.findIndex((d) => d.key === date);
    return days[Math.max(0, Math.floor(i / CHUNK_DAYS) * CHUNK_DAYS)]?.key ?? date;
  };
  const keyFor = (svc: string | null, st: string, date: string) => `${svc}|${st}|${chunkStartOf(date)}`;
  const cacheKey = (date: string) => keyFor(visitKey || null, staffId, date);
  /** Free times on a day, or undefined while not loaded. */
  const slotsOn = (date: string): string[] | undefined => {
    const chunk = cache[cacheKey(date)];
    return chunk ? (chunk[date] ?? NONE) : undefined;
  };

  // Chosen day, or else the first open day not already known to be full
  const date = (() => {
    if (pickedDate && openDays.some((d) => d.key === pickedDate)) return pickedDate;
    for (const d of openDays) {
      const s = slotsOn(d.key);
      if (s === undefined || s.length > 0) return d.key;
    }
    return openDays[0]?.key ?? null;
  })();

  const key = date ? cacheKey(date) : null;
  const slots = date ? (slotsOn(date) ?? null) : NONE;
  const slot = selection && date && selection.key === `${key}|${date}` ? selection.slot : null;
  const selectedDay = days.find((d) => d.key === date) ?? null;

  useEffect(() => {
    if (!service || !date || !key || cache[key] !== undefined) return;
    const from = key.split("|")[2];
    const ctrl = new AbortController();
    const own = reschedule ? `&x=${encodeURIComponent(reschedule.token)}` : "";
    fetch(`/api/slots?b=${encodeURIComponent(slug)}&s=${visitKey}&st=${staffId}&d=${from}&days=${CHUNK_DAYS}${own}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((data: { days?: Record<string, string[]>; left?: Record<string, number> }) => {
        setCache((c) => ({ ...c, [key]: data.days ?? {} }));
        if (data.left) setLeft((l) => ({ ...l, ...data.left }));
      })
      .catch((e) => {
        if (e.name !== "AbortError") setCache((c) => ({ ...c, [key]: {} }));
      });
    return () => ctrl.abort();
  }, [slug, service, visitKey, staffId, date, key, cache, reschedule]);

  useEffect(() => {
    const strip = dayStrip.current;
    const day = strip?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!strip || !day) return;
    const left = day.offsetLeft - strip.offsetLeft;
    if (left < strip.scrollLeft || left + day.offsetWidth > strip.scrollLeft + strip.clientWidth) {
      const smooth = matchMedia("(prefers-reduced-motion: no-preference)").matches;
      strip.scrollTo({ left: left - (strip.clientWidth - day.offsetWidth) / 2, behavior: smooth ? "smooth" : "auto" });
    }
    // Also after a time is chosen: "next free" may pick the day already selected but scrolled away
  }, [date, service, slot]);

  const timeFmt = useMemo(
    () => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }),
    [timeZone],
  );

  const groups = useMemo(() => {
    const g: { label: string; items: string[] }[] = [
      { label: t.book.morning, items: [] },
      { label: t.book.afternoon, items: [] },
      { label: t.book.evening, items: [] },
    ];
    for (const s of slots ?? []) {
      const h = Number(timeFmt.format(new Date(s)).slice(0, 2));
      g[h < 12 ? 0 : h < 17 ? 1 : 2].items.push(s);
    }
    return g.filter((x) => x.items.length);
  }, [slots, timeFmt, t]);

  const dayLabel = (d: DayOption) => (d.key === today ? t.common.today : d.key === tomorrow ? t.common.tomorrow : t.weekdaysShort[d.weekday - 1]);
  const dayPhrase = (key: string) => {
    const d = days.find((x) => x.key === key);
    if (!d) return "";
    return key === today || key === tomorrow ? dayLabel(d) : `${dayLabel(d)} ${d.day}. ${t.months[d.month - 1]}`;
  };

  /** The next step the floating pill offers: the earliest free time for the current choice. */
  const nextFree: { day: string; iso: string; serviceId: string; staffId: string } | null = (() => {
    if (!service) {
      return firstFree ? { day: firstFree.day, iso: firstFree.iso, serviceId: firstFree.serviceId, staffId: "any" } : null;
    }
    const from = date ?? today;
    for (const d of openDays) {
      if (d.key < from) continue;
      const s = slotsOn(d.key);
      if (s === undefined) return null; // still loading
      if (s.length) return { day: d.key, iso: s[0], serviceId: service.id, staffId };
    }
    return null;
  })();

  function takeNextFree() {
    if (!nextFree) return;
    setError(null);
    setServiceId(nextFree.serviceId);
    setStaffId(nextFree.staffId);
    setPickedDate(nextFree.day);
    const booked = nextFree.serviceId === serviceId ? visitKey : nextFree.serviceId;
    setSelection({ key: `${keyFor(booked, nextFree.staffId, nextFree.day)}|${nextFree.day}`, slot: nextFree.iso });
  }

  if (services.length === 0) {
    return <p className="card p-6 text-muted text-center">{t.book.noServices}</p>;
  }

  const n = { service: 1, staff: 2, time: staff.length > 1 ? 3 : 2, details: staff.length > 1 ? 4 : 3 };

  return (
    <div className="space-y-4">
      {/* Moving a booking: what it is now */}
      {reschedule && (
        <div className="card p-4 pl-5 flex items-center gap-3 animate-rise">
          <span className="grid place-items-center size-9 shrink-0 rounded-full bg-accent text-accent-ink">
            <RotateCcw className="size-4" />
          </span>
          <span className="min-w-0">
            <span className="block font-semibold">{reschedule.title}</span>
            <span className="block text-[13px] text-muted">{reschedule.current}</span>
          </span>
        </div>
      )}
      {/* Returning client: one tap to book the same thing */}
      {lastVisit.length > 0 && !service && !reschedule && (
        <button
          type="button"
          onClick={() => {
            chooseVisit(lastVisit.map((s) => s.id));
            setStaffId(lastStaff ? lastStaff.id : "any");
          }}
          className="group w-full text-left card p-4 pr-3 flex items-center gap-4 hover:shadow-lift transition-shadow animate-rise cursor-pointer"
        >
          <span className="grid place-items-center size-11 shrink-0 rounded-full bg-accent text-accent-ink">
            <RotateCcw className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm text-muted">
              {t.book.welcomeBack}
              {savedName && `, ${savedName}`}
            </span>
            <span className="block font-semibold truncate">
              {combineServices(lastVisit).name}
              {lastStaff ? ` · ${lastStaff.name}` : ""}
            </span>
          </span>
          <span className="btn-primary btn-sm shrink-0">
            {t.book.repeat} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>
      )}

      {/* 1. Service: a grid of frosted tiles */}
      {!service ? (
        <section className="animate-rise [animation-delay:220ms]">
          <h2 className="display text-[22px] text-center mb-4">{t.book.chooseService}</h2>
          <ul className="grid grid-cols-2 gap-3">
            {services.map((s, i) => (
              <li key={s.id} className={services.length % 2 === 1 && i === services.length - 1 ? "col-span-2" : ""}>
                <button
                  type="button"
                  onClick={() => {
                    chooseVisit([s.id]);
                    if (s.staffIds.length && staffId !== "any" && !s.staffIds.includes(staffId)) setStaffId("any");
                  }}
                  style={{ animationDelay: `${260 + i * 45}ms` }}
                  className="group card-interactive w-full h-full min-h-[112px] p-4 flex flex-col justify-between gap-5 text-left animate-rise"
                >
                  <span>
                    <span className="block text-[15px] font-semibold leading-snug">{s.name}</span>
                    {s.capacity > 1 && (
                      <span className="mt-1 inline-flex items-center gap-1 text-[11.5px] font-semibold text-accent">
                        <Users className="size-3.5" /> {t.book.groupClass}
                      </span>
                    )}
                  </span>
                  <span className="flex items-end justify-between gap-2">
                    <span className="flex items-center gap-1 text-[12.5px] text-muted">
                      <Clock className="size-3.5" />
                      {formatDuration(s.durationMinutes, t.common.minutes)}
                    </span>
                    <span className="text-[15px] font-bold tabular-nums">{formatPrice(s.priceCents, t.common.priceOnRequest)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="card p-4 pl-5 animate-rise">
          {visit.map((item, i) => (
            <div key={item.id} className={`flex items-center gap-3 ${i ? "mt-3 animate-rise" : ""}`}>
              <span className="grid place-items-center size-7 shrink-0 rounded-full bg-accent text-accent-ink animate-pop">
                <Check className="size-3.5" strokeWidth={3} />
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block font-semibold ${visit.length === 1 ? "truncate" : "leading-snug"}`}>{item.name}</span>
                <span className="block text-[13px] text-muted">
                  {formatDuration(item.durationMinutes, t.common.minutes)} · {formatPrice(item.priceCents, t.common.priceOnRequest)}
                </span>
              </span>
              {i === 0 && services.length > 1 && !reschedule && (
                <button type="button" onClick={() => chooseVisit([])} className="btn-ghost btn-sm text-accent hover:text-accent">
                  {t.book.change}
                </button>
              )}
              {i > 0 && !reschedule && (
                <button
                  type="button"
                  onClick={() => changeExtras(extraIds.filter((id) => id !== item.id))}
                  aria-label={`${t.book.removeService}: ${item.name}`}
                  className="grid place-items-center size-9 shrink-0 rounded-full text-muted hover:text-ink hover:bg-surface-2 cursor-pointer active:scale-95 transition"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          ))}
          {visit.length > 1 && (
            <p className="mt-3 pt-3 border-t border-line flex justify-between gap-3 text-[15px] font-semibold">
              <span>{t.book.total}</span>
              <span className="tabular-nums">
                {formatDuration(service.durationMinutes, t.common.minutes)} · {formatPrice(service.priceCents, t.common.priceOnRequest)}
              </span>
            </p>
          )}
          {addable.length > 0 && (
            <>
              <button type="button" onClick={() => setAdding(!adding)} aria-expanded={adding} className="btn-secondary btn-sm w-full mt-3">
                <Plus className={`size-4 transition-transform ${adding ? "rotate-45" : ""}`} /> {t.book.addService}
              </button>
              {adding && (
                <ul className="mt-2 space-y-2">
                  {addable.map((s, i) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => changeExtras([...extraIds, s.id])}
                        style={{ animationDelay: `${i * 40}ms` }}
                        className="card-interactive w-full p-3 px-4 flex items-center gap-3 text-left animate-rise cursor-pointer"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block text-[15px] font-semibold leading-snug">{s.name}</span>
                          <span className="block text-[12.5px] text-muted">{formatDuration(s.durationMinutes, t.common.minutes)}</span>
                        </span>
                        <span className="text-[15px] font-bold tabular-nums">{formatPrice(s.priceCents, t.common.priceOnRequest)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </section>
      )}

      {/* 2. Staff */}
      {service && staff.length > 1 && (
        <section className="card animate-rise">
          <StepHeader n={n.staff} title={byResource ? t.book.chooseResource : t.book.chooseStaff} done />
          <div className="px-5 pb-5 flex gap-3 overflow-x-auto [scrollbar-width:none]">
            {[{ id: "any", name: byResource ? t.book.anyResource : t.book.anyStaff }, ...staff].map((s) => {
              const active = staffId === s.id;
              return (
                <button key={s.id} type="button" onClick={() => setStaffId(s.id)} aria-pressed={active} className="group shrink-0 w-[76px] flex flex-col items-center gap-2 cursor-pointer active:scale-95 transition-[scale]">
                  <span
                    className={`grid place-items-center size-14 rounded-full text-[15px] font-bold transition ${
                      active ? "bg-accent text-accent-ink ring-4 ring-accent/20 animate-select-pop" : "bg-glass-strong border border-[var(--glass-border)] text-ink group-hover:bg-accent-soft group-hover:-translate-y-0.5"
                    }`}
                  >
                    {s.id === "any" ? <Sparkles className="size-5" /> : initials(s.name)}
                  </span>
                  <span className={`text-[13px] leading-tight text-center transition-colors ${active ? "font-semibold" : "text-muted"}`}>{s.name}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Date and time */}
      {service && (
        <section className="card animate-rise">
          <StepHeader n={n.time} title={t.book.chooseTime} done={!!slot} />
          <div ref={dayStrip} className="flex gap-2 overflow-x-auto px-5 pb-4 snap-x [scrollbar-width:none]">
            {days.map((d) => {
              const open = openDays.includes(d);
              const known = open ? slotsOn(d.key) : NONE;
              const full = known !== undefined && known.length === 0;
              const selected = d.key === date;
              return (
                <button
                  key={d.key}
                  type="button"
                  disabled={!open || full}
                  aria-pressed={selected}
                  onClick={() => setPickedDate(d.key)}
                  className={`choice relative snap-start shrink-0 w-[58px] pt-2 pb-3 rounded-2xl border text-center transition duration-200 cursor-pointer active:scale-95 disabled:cursor-default ${
                    selected
                      ? "bg-ink border-ink text-bg shadow-lift"
                      : open && !full
                        ? "border-[var(--glass-border)] bg-glass-strong backdrop-blur-md hover:border-ink/30"
                        : "border-transparent text-muted/40"
                  }`}
                >
                  <span className="block text-[11px] font-bold uppercase tracking-wide opacity-80 truncate px-1">{dayLabel(d)}</span>
                  <span className="block text-[22px] font-semibold leading-tight tabular-nums">{d.day}</span>
                  <span className="block text-[11px] opacity-75">{t.months[d.month - 1]}</span>
                  {known && known.length > 0 && (
                    <span className={`absolute bottom-1.5 left-1/2 -translate-x-1/2 size-1 rounded-full animate-pop-in transition-colors ${selected ? "bg-bg" : "bg-accent"}`} />
                  )}
                </button>
              );
            })}
          </div>
          <div className="px-5 pb-5 min-h-28">
            {slots === null ? (
              <div className="grid grid-cols-4 gap-2">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="h-11 rounded-xl bg-surface-2 animate-pulse" style={{ animationDelay: `${i * 40}ms` }} />
                ))}
              </div>
            ) : slots.length === 0 ? (
              <p className="text-muted py-8 text-center animate-pop-in">{t.book.noSlots}</p>
            ) : (
              <div className="space-y-4">
                {groups.map((g) => (
                  <div key={g.label}>
                    <p className="eyebrow mb-2">{g.label}</p>
                    <div className="grid grid-cols-4 gap-2 stagger">
                      {g.items.map((s) => (
                        <button
                          key={s}
                          type="button"
                          aria-pressed={slot === s}
                          onClick={() => {
                            setError(null);
                            if (key && date) setSelection({ key: `${key}|${date}`, slot: s });
                          }}
                          className={`choice ${service.capacity > 1 ? "h-14" : "h-11"} rounded-xl border text-[15px] font-semibold tabular-nums transition active:scale-95 cursor-pointer flex flex-col items-center justify-center leading-tight ${
                            slot === s
                              ? "bg-accent border-accent text-accent-ink shadow-[0_8px_20px_-8px_var(--accent)]"
                              : "border-[var(--glass-border)] bg-glass-strong backdrop-blur-md hover:border-accent hover:text-accent"
                          }`}
                        >
                          {timeFmt.format(new Date(s))}
                          {service.capacity > 1 && left[s] !== undefined && (
                            <span className={`text-[11px] font-semibold ${slot === s ? "opacity-90" : left[s] === 1 ? "text-danger" : "text-muted"}`}>
                              {left[s] === 1 ? t.book.lastPlace : `${left[s]} ${t.book.placesLeft}`}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Moving: just confirm the new time */}
      {reschedule && service && slot && key && date && (
        <RescheduleStep
          token={reschedule.token}
          staffId={staffId === "any" ? null : staffId}
          slot={slot}
          time={timeFmt.format(new Date(slot))}
          summary={[selectedDay ? dayPhrase(selectedDay.key) : "", chosenStaff?.name ?? ""].filter(Boolean).join(" · ")}
          labels={{ confirm: reschedule.confirm, confirming: reschedule.confirming, error: t.common.error }}
          onBooked={() => (booked.current = true)}
          onSlotTaken={() => {
            setError(t.book.slotTaken);
            setSelection(null);
            setCache((c) => {
              const next = { ...c };
              delete next[key];
              return next;
            });
          }}
        />
      )}

      {/* 4. Details, with the pill turning into the confirm button */}
      {!reschedule && service && slot && key && date && (
        <DetailsStep
          n={n.details}
          slug={slug}
          serviceId={service.id}
          extraIds={visit.slice(1).map((s) => s.id)}
          staffId={staffId === "any" ? null : staffId}
          slot={slot}
          time={timeFmt.format(new Date(slot))}
          summary={[selectedDay ? dayPhrase(selectedDay.key) : "", formatPrice(service.priceCents, t.common.priceOnRequest), chosenStaff?.name ?? ""]
            .filter(Boolean)
            .join(" · ")}
          t={t}
          onBooked={() => (booked.current = true)}
          onSlotTaken={() => {
            setError(t.book.slotTaken);
            setSelection(null);
            // Drop the stale times so they load again
            setCache((c) => {
              const next = { ...c };
              delete next[key];
              return next;
            });
          }}
        />
      )}
      {error && !slot && <p key={error} className="text-danger text-sm text-center animate-pop-in">{error}</p>}

      {/* Floating pill: always the next step, until a time is chosen */}
      {!slot && nextFree && (
        <FloatingPill key={`${nextFree.serviceId}|${nextFree.iso}`}>
          <button type="button" onClick={takeNextFree} className="group flex w-full items-center gap-3 text-left cursor-pointer" aria-label={`${t.book.nextFree}: ${dayPhrase(nextFree.day)} ${timeFmt.format(new Date(nextFree.iso))}`}>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block text-[11px] font-bold uppercase tracking-[0.14em] opacity-80">{t.book.nextFree}</span>
              <span className="block text-[13px] opacity-90 truncate">
                {dayPhrase(nextFree.day)}
                {!service && ` · ${services.find((s) => s.id === nextFree.serviceId)?.name ?? ""}`}
              </span>
            </span>
            <Odometer value={timeFmt.format(new Date(nextFree.iso))} className="display text-[30px] text-[var(--pill-time)]" />
            <span className="grid place-items-center size-12 shrink-0 rounded-full bg-accent text-accent-ink transition-transform group-hover:translate-x-0.5 group-active:scale-95">
              <ArrowRight className="size-5" />
            </span>
          </button>
        </FloatingPill>
      )}
    </div>
  );
}

function FloatingPill({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 px-3 pb-[max(12px,env(safe-area-inset-bottom))] pointer-events-none">
      <div className="pointer-events-auto mx-auto max-w-xl rounded-full bg-[var(--pill-bg)] text-[var(--pill-fg)] backdrop-blur-2xl backdrop-saturate-150 border border-white/10 shadow-lift p-2 pl-6 animate-sheet">{children}</div>
    </div>
  );
}

// ------------------------------------------------------------ details

function DetailsStep({
  n,
  slug,
  serviceId,
  extraIds,
  staffId,
  slot,
  time,
  summary,
  t,
  onBooked,
  onSlotTaken,
}: {
  n: number;
  slug: string;
  serviceId: string;
  extraIds: string[];
  staffId: string | null;
  slot: string;
  time: string;
  summary: string;
  t: T;
  onBooked: () => void;
  onSlotTaken: () => void;
}) {
  const router = useRouter();
  // Mounted only after a time is picked, so reading saved details is hydration-safe
  const [details, setDetails] = useState<Details>(loadDetails);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, startSubmit] = useTransition();
  const preview = useContext(PreviewContext);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    // The invitation preview never saves anything
    if (preview) return preview();
    startSubmit(async () => {
      const res = await bookAppointment({ slug, serviceId, extraServiceIds: extraIds, staffId, startsAt: slot, ...details, note });
      if (res.ok) {
        writeStorage(DETAILS_KEY, details);
        writeStorage(lastKey(slug), { serviceId, extraIds, staffId } satisfies LastBooking);
        onBooked();
        router.push(`/booking/${res.token}`);
      } else if (res.error === "slot_taken") {
        onSlotTaken();
      } else {
        setError(res.error === "phone" ? t.book.invalidPhone : res.error === "name" ? t.book.invalidName : res.error === "limited" ? t.book.limited : t.common.error);
      }
    });
  }

  return (
    <>
      <section ref={scrollIntoViewOnMount} className="card scroll-mt-4 animate-rise">
        <StepHeader n={n} title={t.book.yourDetails} done={false} />
        <form id="book-form" onSubmit={submit} className="px-5 pb-6 space-y-4">
          <div>
            <label className="label" htmlFor="name">{t.book.name}</label>
            <input id="name" className="input" required minLength={2} autoComplete="name" value={details.name} onChange={(e) => setDetails({ ...details, name: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="phone">{t.book.phone}</label>
            <input
              id="phone"
              className="input tabular-nums"
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="067 123 456"
              value={details.phone}
              onChange={(e) => setDetails({ ...details, phone: e.target.value })}
            />
          </div>
          <div>
            <label className="label" htmlFor="email">{t.book.email}</label>
            <input id="email" className="input" type="email" autoComplete="email" value={details.email} onChange={(e) => setDetails({ ...details, email: e.target.value })} />
            <p className="text-xs text-muted mt-1.5">{t.book.emailHint}</p>
          </div>
          <div>
            <label className="label" htmlFor="note">{t.book.note}</label>
            <input id="note" className="input" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <p className="text-xs text-muted">
            {t.book.privacyNote}{" "}
            <a href="/privacy" target="_blank" className="underline underline-offset-2 hover:text-ink">
              {t.book.privacy}
            </a>
          </p>
        </form>
      </section>

      <FloatingPill>
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1 leading-tight">
            <div className="text-[12.5px] opacity-85 truncate">{summary}</div>
            <Odometer value={time} className="display mt-1 text-[28px] text-[var(--pill-time)]" />
            {error && <div key={error} className="text-[12px] text-[var(--pill-error)] mt-1 animate-pop-in">{error}</div>}
          </div>
          <button form="book-form" type="submit" className="btn-primary h-12 px-5 shrink-0" disabled={submitting}>
            {submitting ? (
              <>
                <span className="spinner" aria-hidden /> {t.book.confirming}
              </>
            ) : (
              <>
                {t.book.confirm.split(" ")[0]} <Check className="size-4" />
              </>
            )}
          </button>
        </div>
      </FloatingPill>
    </>
  );
}

// ------------------------------------------------------------ moving a booking

function RescheduleStep({
  token,
  staffId,
  slot,
  time,
  summary,
  labels,
  onBooked,
  onSlotTaken,
}: {
  token: string;
  staffId: string | null;
  slot: string;
  time: string;
  summary: string;
  labels: { confirm: string; confirming: string; error: string };
  onBooked: () => void;
  onSlotTaken: () => void;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [moving, startMove] = useTransition();

  function move() {
    setError(null);
    startMove(async () => {
      const res = await rescheduleAppointment({ token, startsAt: slot, staffId });
      if (res.ok) {
        onBooked();
        router.push(`/booking/${token}`);
      } else if (res.error === "slot_taken") onSlotTaken();
      else setError(labels.error);
    });
  }

  return (
    <FloatingPill>
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-[12.5px] opacity-85 truncate">{summary}</div>
          <Odometer value={time} className="display mt-1 text-[28px] text-[var(--pill-time)]" />
          {error && <div key={error} className="text-[12px] text-[var(--pill-error)] mt-1 animate-pop-in">{error}</div>}
        </div>
        <button type="button" onClick={move} className="btn-primary h-12 px-5 shrink-0" disabled={moving}>
          {moving ? (
            <>
              <span className="spinner" aria-hidden /> {labels.confirming}
            </>
          ) : (
            <>
              {labels.confirm} <Check className="size-4" />
            </>
          )}
        </button>
      </div>
    </FloatingPill>
  );
}

function StepHeader({ n, title, done }: { n: number; title: string; done: boolean }) {
  return (
    <div className="flex items-center gap-3 px-5 pt-5 pb-3">
      <span
        className={`grid place-items-center size-7 rounded-full text-xs font-bold transition-colors duration-300 ${
          done ? "bg-accent text-accent-ink" : "border border-line text-muted"
        }`}
      >
        {done ? <Check key="done" className="size-3.5 animate-pop" strokeWidth={3} /> : <span key="n" className="animate-pop-in">{n}</span>}
      </span>
      <h2 className="display text-[20px] flex-1">{title}</h2>
    </div>
  );
}
