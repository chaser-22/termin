import { Suspense, ViewTransition } from "react";
import { CalendarCheck, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { PageTransition } from "@/components/PageTransition";
import Link from "next/link";
import { and, asc, eq, gt, inArray, lt, sql } from "drizzle-orm";
import { bookings, customers, services, staff, timeOff, workingHours, type BookingStatus } from "@/db/schema";
import { getDict } from "@/i18n/server";
import type { Dict } from "@/i18n/dict";
import { redirect } from "next/navigation";
import { requireBusiness } from "@/lib/server/auth";
import { managedBusiness } from "@/lib/server/admin";
import { db } from "@/lib/server/db";
import { asBooked } from "@/lib/client";
import { formatDateLong } from "@/lib/format";
import { LOCALE_INFO } from "@/i18n/locales";
import { addDays, dateKeyOf, formatMinutes, formatTime, isDateKey, isoWeekday, localToInstant, minutesOfDay, todayKey } from "@/lib/time";
import { appOrigin } from "@/lib/server/url";
import { BookingActions } from "./BookingActions";
import { NewBookingForm } from "./NewBookingForm";
import { MoveBooking } from "./MoveBooking";
import { Odometer } from "@/components/Odometer";
import { Welcome } from "./Welcome";

const PX_PER_MIN = 1.2;

export default function CalendarPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <PageTransition>
      <Suspense fallback={<div className="h-[70vh] rounded-2xl bg-surface-2 animate-pulse" />}>
        <Calendar searchParams={searchParams} />
      </Suspense>
    </PageTransition>
  );
}

// A block per booking: a tinted fill with a solid edge on the left in the status colour
const STATUS_STYLE: Record<BookingStatus, string> = {
  confirmed: "bg-accent-soft border-l-accent text-ink",
  completed: "bg-ok-soft border-l-ok text-ink",
  no_show: "bg-danger-soft border-l-danger text-muted line-through",
  cancelled: "bg-surface-2 border-l-line text-muted line-through opacity-70",
};

async function Calendar({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  // A customer's calendar is theirs: while editing their page, go to the setup tabs
  if (await managedBusiness()) redirect("/dashboard/services");
  const { business } = await requireBusiness();
  const { locale, t } = await getDict();
  const tz = business.timezone;
  const today = todayKey(tz);
  const date = typeof sp.date === "string" && isDateKey(sp.date) ? sp.date : today;
  const selectedId = typeof sp.b === "string" ? sp.b : null;
  const weekday = isoWeekday(date);

  const d = await db();
  const dayStart = localToInstant(date, 0, tz);
  const dayEnd = localToInstant(addDays(date, 1), 0, tz);
  const [allStaff, serviceRows, dayRows, dayOff] = await Promise.all([
    d.select().from(staff).where(eq(staff.businessId, business.id)).orderBy(asc(staff.sortOrder), asc(staff.createdAt)),
    d.select().from(services).where(eq(services.businessId, business.id)).orderBy(asc(services.sortOrder)),
    d
      .select({ booking: bookings, customer: customers })
      .from(bookings)
      .innerJoin(customers, eq(customers.id, bookings.customerId))
      .where(and(eq(bookings.businessId, business.id), lt(bookings.startsAt, dayEnd), gt(bookings.endsAt, dayStart)))
      .orderBy(asc(bookings.startsAt)),
    d.select().from(timeOff).where(and(eq(timeOff.businessId, business.id), lt(timeOff.startsAt, dayEnd), gt(timeOff.endsAt, dayStart))),
  ]);
  const dayBookings = dayRows.map((row) => ({ ...row, customer: asBooked(row.booking, row.customer) }));
  // Hidden staff still appear on days they have bookings, so nothing disappears
  const staffRows = allStaff.filter((s) => s.active || dayBookings.some(({ booking }) => booking.staffId === s.id));
  const cancelled = dayBookings.filter(({ booking }) => booking.status === "cancelled");
  const hours = staffRows.length
    ? await d.select().from(workingHours).where(and(inArray(workingHours.staffId, staffRows.map((s) => s.id)), eq(workingHours.weekday, weekday)))
    : [];

  const serviceById = new Map(serviceRows.map((s) => [s.id, s]));
  // Everything booked for a visit, as "Gel + Manicure"
  const namesOf = (b: { serviceId: string; extraServiceIds: string[] | null }) =>
    [b.serviceId, ...(b.extraServiceIds ?? [])].flatMap((id) => serviceById.get(id)?.name ?? []).join(" + ");
  // Visible range: working hours and any bookings, rounded to whole hours
  const mins = [
    ...hours.flatMap((h) => [h.startMinute, h.endMinute]),
    ...dayBookings.flatMap(({ booking }) => [minutesOfDay(booking.startsAt, tz), minutesOfDay(booking.endsAt, tz) || 1440]),
  ];
  const startMin = mins.length ? Math.floor(Math.min(...mins) / 60) * 60 : 8 * 60;
  const endMin = mins.length ? Math.ceil(Math.max(...mins) / 60) * 60 : 20 * 60;
  const height = (endMin - startMin) * PX_PER_MIN;

  const active = dayBookings.filter(({ booking }) => booking.status === "confirmed" || booking.status === "completed");
  const selected = dayBookings.find(({ booking }) => booking.id === selectedId) ?? null;
  const nowMin = date === today ? minutesOfDay(new Date(), tz) : null;
  const link = `${await appOrigin()}/${business.slug}`;
  const [[anyBooking], [nextRow]] = await Promise.all([
    d.select({ id: bookings.id }).from(bookings).where(eq(bookings.businessId, business.id)).limit(1),
    d
      .select({ startsAt: bookings.startsAt, customer: sql<string>`coalesce(${bookings.clientName}, ${customers.name})`, serviceId: bookings.serviceId, extraServiceIds: bookings.extraServiceIds })
      .from(bookings)
      .innerJoin(customers, eq(customers.id, bookings.customerId))
      .where(and(eq(bookings.businessId, business.id), eq(bookings.status, "confirmed"), gt(bookings.startsAt, new Date())))
      .orderBy(asc(bookings.startsAt))
      .limit(1),
  ]);
  const hrefFor = (params: { date?: string; b?: string }) => {
    const q = new URLSearchParams();
    const dd = params.date ?? date;
    if (dd !== today) q.set("date", dd);
    if (params.b) q.set("b", params.b);
    const s = q.toString();
    return s ? `/dashboard?${s}` : "/dashboard";
  };

  return (
    <div className="space-y-5 stagger">
      <Welcome business={business} link={link} hasBookings={!!anyBooking} next={nextRow ? { ...nextRow, service: namesOf(nextRow) } : null} now={new Date()} t={t} locale={locale} />
      {/* Day header */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex h-10 items-center rounded-xl border border-line/80 bg-surface p-1 shadow-soft">
          <Link href={hrefFor({ date: addDays(date, -1) })} transitionTypes={["day-prev"]} className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink" aria-label={t.dash.prevDay}><ChevronLeft className="size-4" /></Link>
          <Link href={hrefFor({ date: today })} transitionTypes={[today < date ? "day-prev" : "day-next"]} className={`h-8 rounded-lg px-3 text-[13.5px] font-semibold leading-8 transition ${date === today ? "bg-ink text-bg" : "text-ink hover:bg-surface-2"}`}>{t.common.today}</Link>
          <Link href={hrefFor({ date: addDays(date, 1) })} transitionTypes={["day-next"]} className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink" aria-label={t.dash.nextDay}><ChevronRight className="size-4" /></Link>
        </div>
        <ViewTransition
            key={date}
            enter={{ "day-next": "day-next", "day-prev": "day-prev", default: "none" }}
            exit={{ "day-next": "day-next", "day-prev": "day-prev", default: "none" }}
            default="none"
          >
            <h1 className="display text-[26px] sm:text-[30px] font-semibold tracking-[-0.025em]">{formatDateLong(date, t, locale)}</h1>
          </ViewTransition>
        <div className="ml-auto flex h-10 items-center gap-2 rounded-xl border border-line/80 bg-surface px-3.5 text-sm text-muted shadow-soft">
          <CalendarCheck className="size-4 text-accent" />
          <span>
            <Odometer value={String(active.length)} className="font-bold text-ink" />{" "}
            {new Intl.PluralRules(LOCALE_INFO[locale].tag).select(active.length) === "one" ? t.dash.bookingToday : t.dash.bookingsToday}
          </span>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px] items-start">
        <div className="space-y-3 min-w-0">
        {/* Time grid */}
        <ViewTransition
            key={date}
            enter={{ "day-next": "day-next", "day-prev": "day-prev", default: "none" }}
            exit={{ "day-next": "day-next", "day-prev": "day-prev", default: "none" }}
            default="none"
          >
        <div className="card overflow-x-auto rounded-[22px]">
          {staffRows.length === 0 ? (
            <p className="p-8 text-center text-muted">{date === today && !anyBooking ? t.trial.noBookings : t.dash.noBookings}</p>
          ) : (
            <div className="min-w-fit">
              <div className="flex border-b border-line sticky top-0 bg-surface z-[1]">
                <div className="w-14 shrink-0" />
                {staffRows.map((s) => (
                  <div key={s.id} className="flex flex-1 min-w-36 items-center gap-2.5 px-3 py-3 text-sm font-semibold border-l border-line">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft text-[12px] font-bold text-accent">{s.name.trim().charAt(0).toUpperCase()}</span>
                    <span className="truncate">{s.name}</span>
                  </div>
                ))}
              </div>
              <div className="flex relative my-3" style={{ height }}>
                {/* Hour labels */}
                <div className="w-14 shrink-0 relative">
                  {Array.from({ length: (endMin - startMin) / 60 + 1 }).map((_, i) => (
                    <span key={i} className="absolute right-2 -translate-y-1/2 text-[11px] text-muted tabular-nums" style={{ top: i * 60 * PX_PER_MIN }}>
                      {formatMinutes(startMin + i * 60)}
                    </span>
                  ))}
                </div>
                {staffRows.map((s) => {
                  const staffHours = hours.filter((h) => h.staffId === s.id);
                  return (
                    <div key={s.id} className="flex-1 min-w-36 relative border-l border-line bg-surface-2/60">
                      {/* Working hours shown as white */}
                      {staffHours.map((h) => (
                        <div key={h.id} className="absolute inset-x-0 bg-surface" style={{ top: (h.startMinute - startMin) * PX_PER_MIN, height: (h.endMinute - h.startMinute) * PX_PER_MIN }} />
                      ))}
                      {/* Hour lines */}
                      {Array.from({ length: (endMin - startMin) / 60 }).map((_, i) => (
                        <div key={i} className="absolute inset-x-0 border-t border-line/70" style={{ top: i * 60 * PX_PER_MIN }} />
                      ))}
                      {/* Time off: striped, under any bookings that were already there */}
                      {dayOff
                        .filter((o) => o.staffId === null || o.staffId === s.id)
                        .map((o) => {
                          const from = Math.max(startMin, o.startsAt <= dayStart ? 0 : minutesOfDay(o.startsAt, tz));
                          const to = Math.min(endMin, o.endsAt >= dayEnd ? 1440 : minutesOfDay(o.endsAt, tz));
                          if (to <= from) return null;
                          return (
                            <div
                              key={o.id}
                              className="absolute inset-x-0 overflow-hidden px-2 py-1 text-[11px] font-semibold text-muted pointer-events-none animate-pop-in"
                              style={{
                                top: (from - startMin) * PX_PER_MIN,
                                height: (to - from) * PX_PER_MIN,
                                background: "repeating-linear-gradient(135deg, color-mix(in srgb, var(--muted) 14%, transparent) 0 6px, transparent 6px 12px)",
                              }}
                            >
                              {t.dash.offLabel}
                              {o.note ? ` · ${o.note}` : ""}
                            </div>
                          );
                        })}
                      {groupForGrid(dayBookings.filter(({ booking }) => booking.staffId === s.id && booking.status !== "cancelled"))
                        .map(({ booking, customer, count }, i) => {
                          const top = (minutesOfDay(booking.startsAt, tz) - startMin) * PX_PER_MIN;
                          const h = Math.max(22, (booking.endsAt.getTime() - booking.startsAt.getTime()) / 60_000 * PX_PER_MIN - 2);
                          const service = serviceById.get(booking.serviceId);
                          const isClass = (service?.capacity ?? 1) > 1;
                          const inSelectedClass = isClass && selected && selected.booking.serviceId === booking.serviceId && selected.booking.startsAt.getTime() === booking.startsAt.getTime() && selected.booking.staffId === booking.staffId;
                          return (
                            <Link
                              key={booking.id}
                              href={hrefFor({ b: booking.id })}
                              scroll={false}
                              className={`absolute inset-x-1 rounded-lg border-l-[3px] px-2 py-1 text-xs leading-tight overflow-hidden animate-pop-in hover:shadow-md hover:-translate-y-px transition-[box-shadow,translate] duration-200 ${STATUS_STYLE[booking.status]} ${
                                booking.id === selectedId || inSelectedClass ? "ring-2 ring-accent" : ""
                              }`}
                              style={{ top: top + 1, height: h, animationDelay: `${120 + i * 40}ms` }}
                            >
                              <span className="font-semibold tabular-nums">{formatTime(booking.startsAt, tz)}</span>{" "}
                              {isClass ? (
                                <>
                                  {service?.name} <span className="font-semibold tabular-nums">· {count}/{service?.capacity}</span>
                                </>
                              ) : (
                                customer.name
                              )}
                              {h > 30 && !isClass && <span className="block text-muted truncate">{namesOf(booking)}</span>}
                            </Link>
                          );
                        })}
                    </div>
                  );
                })}
                {nowMin !== null && nowMin >= startMin && nowMin <= endMin && (
                  <div className="absolute left-14 right-0 border-t-2 border-danger pointer-events-none" style={{ top: (nowMin - startMin) * PX_PER_MIN }}>
                    <span className="absolute -left-1.5 -top-[5px] size-2 rounded-full bg-danger animate-pulse-now" />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        </ViewTransition>
        {cancelled.length > 0 && (
          <details className="px-1" open={cancelled.some(({ booking }) => booking.id === selectedId)}>
            <summary className="cursor-pointer text-sm text-muted list-none hover:text-ink transition-colors inline-flex items-center gap-1">
              {t.dash.cancelledList} ({cancelled.length}) <ChevronDown className="summary-chevron size-3.5" />
            </summary>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {cancelled.map(({ booking, customer }) => (
                <li key={booking.id}>
                  <Link href={hrefFor({ b: booking.id })} scroll={false} className={`text-muted line-through hover:text-ink ${booking.id === selectedId ? "text-ink font-medium" : ""}`}>
                    <span className="tabular-nums">{formatTime(booking.startsAt, tz)}</span> {customer.name}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        )}
        </div>

        {/* Side panel */}
        <aside className="space-y-5 order-first lg:order-none lg:sticky lg:top-7">
          {selected && (serviceById.get(selected.booking.serviceId)?.capacity ?? 1) > 1 && (
            <div className="card p-4">
              <p className="display text-[20px]">
                {serviceById.get(selected.booking.serviceId)?.name}{" "}
                <span className="text-muted text-base tabular-nums">{formatTime(selected.booking.startsAt, tz)}</span>
              </p>
              <p className="eyebrow mt-3 mb-1.5">{t.dash.attendees}</p>
              <ul className="space-y-0.5 text-sm">
                {dayBookings
                  .filter(({ booking }) => booking.serviceId === selected.booking.serviceId && booking.staffId === selected.booking.staffId && booking.startsAt.getTime() === selected.booking.startsAt.getTime())
                  .map(({ booking, customer }) => (
                    <li key={booking.id}>
                      <Link
                        href={hrefFor({ b: booking.id })}
                        scroll={false}
                        className={`flex justify-between rounded-lg px-2 py-1 hover:bg-surface ${booking.id === selectedId ? "bg-surface font-semibold" : ""} ${booking.status === "cancelled" ? "line-through text-muted" : ""}`}
                      >
                        {customer.name}
                        <span className="text-muted tabular-nums">{customer.phone ?? ""}</span>
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          )}
          {selected && (
            <ViewTransition exit="panel-out" default="none">
            <SelectedBooking
              key={selected.booking.id}
              data={selected}
              serviceName={namesOf(selected.booking)}
              staffName={staffRows.find((s) => s.id === selected.booking.staffId)?.name ?? ""}
              businessName={business.name}
              tz={tz}
              t={t}
              closeHref={hrefFor({})}
              date={date}
              staff={staffRows.filter((s) => s.active).map((s) => ({ id: s.id, name: s.name }))}
            />
            </ViewTransition>
          )}
          <NewBookingForm
            date={date}
            services={serviceRows.filter((s) => s.active).map((s) => ({ id: s.id, name: s.name, durationMinutes: s.durationMinutes }))}
            staff={staffRows.filter((s) => s.active).map((s) => ({ id: s.id, name: s.name }))}
            defaultTime={nowMin !== null ? formatMinutes(Math.ceil(nowMin / 15) * 15 % 1440) : "09:00"}
            t={{ dash: t.dash, book: t.book, common: t.common }}
          />
        </aside>
      </div>
    </div>
  );
}

function SelectedBooking({
  data,
  serviceName,
  staffName,
  businessName,
  tz,
  t,
  closeHref,
  date,
  staff: team,
}: {
  data: { booking: typeof bookings.$inferSelect; customer: typeof customers.$inferSelect };
  serviceName: string;
  staffName: string;
  businessName: string;
  tz: string;
  t: Dict;
  closeHref: string;
  date: string;
  staff: { id: string; name: string }[];
}) {
  const { booking, customer } = data;
  const statusLabel: Record<BookingStatus, string> = {
    confirmed: t.dash.statusConfirmed,
    cancelled: t.dash.statusCancelled,
    no_show: t.dash.statusNoShow,
    completed: t.dash.statusCompleted,
  };
  const digits = customer.phone?.replace(/\D/g, "") ?? "";
  const time = formatTime(booking.startsAt, tz);
  const reminder = encodeURIComponent(`${businessName}: ${serviceName}, ${time}.`);
  return (
    <div className="card p-4 space-y-3 animate-sheet">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="display text-[22px]">{customer.name}</p>
          <p className="text-sm text-muted tabular-nums">
            {time}–{formatTime(booking.endsAt, tz)} · {serviceName} · {staffName}
          </p>
        </div>
        <Link href={closeHref} scroll={false} className="close-x grid size-8 -mr-1.5 -mt-1 place-items-center rounded-full text-muted hover:text-ink hover:bg-surface-2 text-lg leading-none" aria-label={t.common.close}>×</Link>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <span key={booking.status} className="chip bg-surface-2 text-ink animate-pop-in">{statusLabel[booking.status]}</span>
      </div>
      {booking.note && <p className="text-sm rounded-lg bg-warn-soft text-warn px-3 py-2 animate-rise [animation-delay:120ms]">{booking.note}</p>}
      {customer.phone ? (
        <>
          <div className="grid grid-cols-3 gap-2">
            <a href={`tel:${customer.phone}`} className="btn-secondary btn-sm">Tel</a>
            <a href={`viber://chat?number=%2B${digits}`} className="btn-secondary btn-sm">Viber</a>
            <a href={`https://wa.me/${digits}?text=${reminder}`} target="_blank" rel="noreferrer" className="btn-secondary btn-sm">WhatsApp</a>
          </div>
          <p className="text-xs text-muted tabular-nums">{customer.phone}</p>
        </>
      ) : (
        <p className="text-xs text-muted">{t.dash.noPhone}</p>
      )}
      {booking.status === "confirmed" && booking.startsAt > new Date() && (
        <MoveBooking bookingId={booking.id} date={date} time={time} staffId={booking.staffId} staff={team} t={{ dash: t.dash, common: t.common }} />
      )}
      <BookingActions
        key={booking.id}
        id={booking.id}
        status={booking.status}
        upcoming={dateKeyOf(booking.startsAt, tz) > todayKey(tz)}
        labels={{ completed: t.dash.markCompleted, noShow: t.dash.markNoShow, cancel: t.common.cancel, restore: t.dash.restore, restoreConflict: t.dash.restoreConflict, error: t.common.error, cancelConfirm: t.booking.cancelConfirm, notified: t.dash.clientNotified, tellCancelled: t.dash.tellCancelled, tellRestored: t.dash.tellRestored }}
      />
    </div>
  );
}

/** Several bookings of the same class (same service, person and start) become one block with a count. */
function groupForGrid<T extends { booking: { serviceId: string; staffId: string; startsAt: Date } }>(rows: T[]): (T & { count: number })[] {
  const groups = new Map<string, T & { count: number }>();
  for (const row of rows) {
    const key = `${row.booking.serviceId}|${row.booking.staffId}|${row.booking.startsAt.getTime()}`;
    const g = groups.get(key);
    if (g) g.count++;
    else groups.set(key, { ...row, count: 1 });
  }
  return [...groups.values()];
}
