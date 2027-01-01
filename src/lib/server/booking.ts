import "server-only";
import { and, asc, count, eq, gt, inArray, isNotNull, isNull, lt, ne, or, sql, type SQL } from "drizzle-orm";
import { bookings, businesses, classTimes, customers, services, serviceStaff, staff, timeOff, workingHours, type Business, type BookingSource, type Service } from "@/db/schema";
import type { Locale } from "@/i18n/dict";
import { combineServices, MAX_SERVICES } from "@/lib/services";
import { availableStarts, fits, mergeStaffSlots, placesTaken } from "@/lib/slots";
import { addDays, dateKeyOf, localToInstant, todayKey, type DateKey } from "@/lib/time";
import { randomToken, sha256 } from "./crypto";
import { db } from "./db";

type Tx = Parameters<Parameters<Awaited<ReturnType<typeof db>>["transaction"]>[0]>[0];
type Conn = Awaited<ReturnType<typeof db>> | Tx;

export function bookableRange(business: Business, now = new Date()) {
  const first = todayKey(business.timezone, now);
  return { first, last: addDays(first, business.maxDaysAhead) };
}

function dayBounds(date: DateKey, timeZone: string) {
  return { start: localToInstant(date, 0, timeZone), end: localToInstant(addDays(date, 1), 0, timeZone) };
}

type Busy = { staffId: string; serviceId?: string; startsAt: Date; endsAt: Date; off?: true };

/**
 * Time that's taken for each person/resource between from and to: their
 * bookings, plus time off (their own and the whole business's). Time off has
 * no service, so it never counts as a shared class place. `exclude` leaves one
 * booking out, so a booking being moved doesn't block its own new time.
 */
async function busyFor(conn: Conn, businessId: string, staffIds: string[], from: Date, to: Date, exclude?: string): Promise<Busy[]> {
  if (staffIds.length === 0) return [];
  const [booked, off] = await Promise.all([
    conn
      .select({ staffId: bookings.staffId, serviceId: bookings.serviceId, startsAt: bookings.startsAt, endsAt: bookings.endsAt })
      .from(bookings)
      .where(
        and(
          inArray(bookings.staffId, staffIds),
          ne(bookings.status, "cancelled"),
          lt(bookings.startsAt, to),
          gt(bookings.endsAt, from),
          exclude ? ne(bookings.id, exclude) : undefined,
        ),
      ),
    conn
      .select({ staffId: timeOff.staffId, startsAt: timeOff.startsAt, endsAt: timeOff.endsAt })
      .from(timeOff)
      .where(
        and(
          eq(timeOff.businessId, businessId),
          or(isNull(timeOff.staffId), inArray(timeOff.staffId, staffIds)),
          lt(timeOff.startsAt, to),
          gt(timeOff.endsAt, from),
        ),
      ),
  ]);
  const offPerStaff = off.flatMap((o) =>
    (o.staffId ? [o.staffId] : staffIds).map((staffId) => ({ staffId, startsAt: o.startsAt, endsAt: o.endsAt, off: true as const })),
  );
  return [...booked, ...offPerStaff];
}

/**
 * Active people/resources of a business in display order, optionally just one.
 * With `serviceIds`, only those who can do every one of them (a service with no
 * links is done by everyone).
 */
async function activeStaffIds(conn: Conn, businessId: string, staffId: string | null, serviceIds?: string[]) {
  const rows = await conn
    .select({ id: staff.id })
    .from(staff)
    .where(and(eq(staff.businessId, businessId), eq(staff.active, true), staffId ? eq(staff.id, staffId) : undefined))
    .orderBy(asc(staff.sortOrder), asc(staff.createdAt));
  const ids = rows.map((r) => r.id);
  if (!serviceIds) return ids;
  const links = await conn.select().from(serviceStaff).where(inArray(serviceStaff.serviceId, serviceIds));
  return ids.filter((id) =>
    serviceIds.every((serviceId) => {
      const theirs = links.filter((l) => l.serviceId === serviceId);
      return theirs.length === 0 || theirs.some((l) => l.staffId === id);
    }),
  );
}

/** One day's free starts, merged across staff, with places left for classes. */
type DaySlots = { starts: string[]; left: Record<string, number> };

/**
 * Free starts for `service` from `first` to `last` (inclusive), per day, in
 * three queries. For a class, the people are those on its schedule.
 */
async function computeSlots(conn: Conn, business: Business, service: Service, staffIds: string[], first: DateKey, last: DateKey, now: Date, exclude?: string) {
  const schedule = await conn.select().from(classTimes).where(eq(classTimes.serviceId, service.id));
  const isScheduled = schedule.length > 0;
  const ids = isScheduled ? staffIds.filter((id) => schedule.some((c) => c.staffId === id)) : staffIds;
  const [hours, busy] = await Promise.all([
    ids.length ? conn.select().from(workingHours).where(inArray(workingHours.staffId, ids)) : [],
    busyFor(conn, business.id, ids, dayBounds(first, business.timezone).start, dayBounds(last, business.timezone).end, exclude),
  ]);
  const result: Record<DateKey, DaySlots> = {};
  for (let date = first; date <= last; date = addDays(date, 1)) {
    const left: Record<string, number> = {};
    const perStaff = ids.map((id) => {
      const staffBusy = busy.filter((b) => b.staffId === id);
      const starts = availableStarts({
        date,
        timeZone: business.timezone,
        hours: hours.filter((h) => h.staffId === id),
        busy: staffBusy,
        durationMinutes: service.durationMinutes,
        stepMinutes: business.slotStepMinutes,
        now,
        minNoticeMinutes: business.minNoticeMinutes,
        capacity: service.capacity,
        serviceId: service.id,
        classTimes: isScheduled ? schedule.filter((c) => c.staffId === id) : undefined,
      });
      if (service.capacity > 1) {
        for (const st of starts) {
          const iso = st.toISOString();
          left[iso] = Math.max(left[iso] ?? 0, service.capacity - placesTaken(st, staffBusy, service.id));
        }
      }
      return { staffId: id, starts };
    });
    result[date] = { starts: mergeStaffSlots(perStaff).map((s) => s.start.toISOString()), left };
  }
  return result;
}

/**
 * The services of one visit as one (see combineServices), or null if one is
 * missing. A new online booking (`offered`) also needs them all on offer, and
 * several only when none is a class, which runs at its own set times.
 */
async function visitService(conn: Conn, business: Business, ids: string[], offered: boolean): Promise<Service | null> {
  if (ids.length === 0 || ids.length > MAX_SERVICES || new Set(ids).size !== ids.length) return null;
  const rows = await conn
    .select()
    .from(services)
    .where(and(eq(services.businessId, business.id), inArray(services.id, ids), offered ? eq(services.active, true) : undefined));
  const list = ids.flatMap((id) => rows.find((r) => r.id === id) ?? []);
  if (list.length !== ids.length) return null;
  if (offered && list.length > 1) {
    if (list.some((s) => s.capacity > 1)) return null;
    const scheduled = await conn.select({ id: classTimes.id }).from(classTimes).where(inArray(classTimes.serviceId, ids)).limit(1);
    if (scheduled.length) return null;
  }
  return combineServices(list);
}

/** Gives each row's service the name, length and price of everything in its booking. */
export async function withAllServices<R extends { booking: { extraServiceIds: string[] | null }; service: Service }>(conn: Conn, rows: R[]): Promise<R[]> {
  const ids = rows.flatMap((r) => r.booking.extraServiceIds ?? []);
  if (ids.length === 0) return rows;
  const extra = await conn.select().from(services).where(inArray(services.id, ids));
  return rows.map((r) => ({
    ...r,
    service: combineServices([r.service, ...(r.booking.extraServiceIds ?? []).flatMap((id) => extra.find((s) => s.id === id) ?? [])]),
  }));
}

/** Free start times on one day, for one staff member or anyone. */
export async function getSlots(business: Business, serviceIds: string | string[], staffId: string | null, date: DateKey) {
  const now = new Date();
  const range = bookableRange(business, now);
  if (date < range.first || date > range.last) return [];
  const d = await db();
  const ids = [serviceIds].flat();
  const service = await visitService(d, business, ids, true);
  if (!service) return [];
  const staffIds = await activeStaffIds(d, business.id, staffId, ids);
  return (await computeSlots(d, business, service, staffIds, date, date, now))[date].starts;
}

/**
 * Free start times for each day from `from` for `days` days (clipped to the
 * booking window). Days with no times are included as []. `left` has places
 * left per start, for classes only.
 */
export async function getSlotsRange(business: Business, serviceIds: string | string[], staffId: string | null, from: DateKey, days: number, exclude?: string) {
  const now = new Date();
  const range = bookableRange(business, now);
  const first = from < range.first ? range.first : from;
  const lastWanted = addDays(first, Math.max(1, Math.min(days, 31)) - 1);
  const last = lastWanted > range.last ? range.last : lastWanted;
  const result: Record<DateKey, string[]> = {};
  const left: Record<string, number> = {};
  if (first > last) return { days: result, left };

  const d = await db();
  const ids = [serviceIds].flat();
  const service = await visitService(d, business, ids, true);
  if (!service) return { days: result, left };
  const staffIds = await activeStaffIds(d, business.id, staffId, ids);
  const computed = await computeSlots(d, business, service, staffIds, first, last, now, exclude);
  for (const [date, day] of Object.entries(computed)) {
    result[date] = day.starts;
    Object.assign(left, day.left);
  }
  return { days: result, left };
}

/** The earliest free time in the next `days` days for the shortest active service, and that service. */
export async function firstFreeSlot(business: Business, days = 7) {
  const d = await db();
  const shortest = await d.query.services.findFirst({
    where: and(eq(services.businessId, business.id), eq(services.active, true)),
    orderBy: (s, { asc }) => [asc(s.durationMinutes)],
  });
  if (!shortest) return null;
  const { days: range } = await getSlotsRange(business, shortest.id, null, todayKey(business.timezone), days);
  for (const date of Object.keys(range).sort()) {
    if (range[date].length) return { serviceId: shortest.id, start: new Date(range[date][0]) };
  }
  return null;
}

export type CreateBookingInput = {
  business: Business;
  serviceId: string;
  /** More services in the same visit, done straight after */
  extraServiceIds?: string[];
  staffId: string | null;
  startsAt: Date;
  name: string;
  /** Required online; walk-ins from the dashboard may leave it out */
  phone: string | null;
  email?: string | null;
  note?: string | null;
  source: BookingSource;
  // Language for the customer's reminder
  locale?: Locale | null;
  /** The online visitor's address, for the hourly limit */
  ip?: string | null;
};

export type CreateBookingResult =
  | { ok: true; publicToken: string; bookingId: string }
  | { ok: false; error: "slot_taken" | "time_off" | "invalid" | "limited" };

// What one person can book online. Generous for real clients (a family on one
// phone, a whole office on one connection), small for someone filling a calendar.
export const ONLINE_PER_IP_HOUR = 8;
export const ONLINE_PER_EMAIL_HOUR = 5;
export const UPCOMING_PER_PHONE = 4;

/**
 * Whether this online booking is one too many. Each thing counted is locked
 * first, so requests sent all at once can't all slip under the limit.
 */
async function overLimit(tx: Tx, input: CreateBookingInput, ipHash: string | null, now = new Date()) {
  const hourAgo = new Date(now.getTime() - 3_600_000);
  await tx.update(bookings).set({ ipHash: null }).where(and(isNotNull(bookings.ipHash), lt(bookings.createdAt, hourAgo)));
  const lock = (key: string) => tx.execute(sql`select pg_advisory_xact_lock(hashtext(${key}))`);
  const total = async (where: SQL | undefined) => (await tx.select({ n: count() }).from(bookings).where(where))[0].n;

  if (ipHash) {
    await lock(`ip:${ipHash}`);
    if ((await total(and(eq(bookings.ipHash, ipHash), gt(bookings.createdAt, hourAgo)))) >= ONLINE_PER_IP_HOUR) return true;
  }
  if (input.phone) {
    await lock(`phone:${input.business.id}:${input.phone}`);
    const [held] = await tx
      .select({ n: count() })
      .from(bookings)
      .innerJoin(customers, eq(customers.id, bookings.customerId))
      .where(
        and(
          eq(customers.businessId, input.business.id),
          eq(customers.phone, input.phone),
          eq(bookings.source, "online"),
          eq(bookings.status, "confirmed"),
          gt(bookings.startsAt, now),
        ),
      );
    if (held.n >= UPCOMING_PER_PHONE) return true;
  }
  // Each booking with an email sends a confirmation there, so one address can't be flooded
  const email = input.email?.toLowerCase();
  if (email) {
    await lock(`email:${email}`);
    const sent = await total(and(sql`lower(${bookings.clientEmail}) = ${email}`, eq(bookings.source, "online"), gt(bookings.createdAt, hourAgo)));
    if (sent >= ONLINE_PER_EMAIL_HOUR) return true;
  }
  return false;
}

/**
 * Creates a booking if the time is still free. Online bookings must match an
 * offered slot; walk-ins and phone bookings from the dashboard only need the
 * staff member to be free. Staff rows are locked so two people can't take the
 * same time at once.
 */
export async function createBooking(input: CreateBookingInput): Promise<CreateBookingResult> {
  const d = await db();
  const serviceIds = [input.serviceId, ...(input.extraServiceIds ?? [])];
  const service = await visitService(d, input.business, serviceIds, input.source === "online");
  if (!service) return { ok: false, error: "invalid" };
  // A pre-built page nobody has claimed takes no real bookings
  if (input.business.draft) return { ok: false, error: "invalid" };

  const startsAt = input.startsAt;
  const endsAt = new Date(startsAt.getTime() + service.durationMinutes * 60_000);
  const date = dateKeyOf(startsAt, input.business.timezone);
  if (input.source === "online") {
    const range = bookableRange(input.business);
    if (date < range.first || date > range.last) return { ok: false, error: "invalid" };
  }

  const ipHash = input.source === "online" && input.ip ? sha256(input.ip) : null;
  return d.transaction(async (tx) => {
    // Before any staff row is locked, so every booking takes its locks in the same order
    if (input.source === "online" && (await overLimit(tx, input, ipHash))) return { ok: false as const, error: "limited" as const };
    // Online bookings only go to people/resources that do this service; the
    // business itself may book anyone from the dashboard.
    const candidates = await activeStaffIds(tx, input.business.id, input.staffId, input.source === "online" ? serviceIds : undefined);
    let chosen: string | null = null;
    let blockedByTimeOff = false;
    for (const staffId of candidates) {
      await tx.select({ id: staff.id }).from(staff).where(eq(staff.id, staffId)).for("update");
      if (input.source === "online") {
        const day = (await computeSlots(tx, input.business, service, [staffId], date, date, new Date()))[date];
        if (day.starts.includes(startsAt.toISOString())) {
          chosen = staffId;
          break;
        }
      } else {
        const busy = await busyFor(tx, input.business.id, [staffId], startsAt, endsAt);
        if (fits(startsAt, endsAt, busy, service.capacity, service.id)) {
          chosen = staffId;
          break;
        }
        // Free of bookings but inside time off: say so, rather than "already booked"
        if (fits(startsAt, endsAt, busy.filter((b) => !b.off), service.capacity, service.id)) blockedByTimeOff = true;
      }
    }
    if (!chosen) return { ok: false as const, error: blockedByTimeOff ? ("time_off" as const) : ("slot_taken" as const) };

    // A known phone means a returning client, so no second record. Only the business
    // may rename them: online, anyone can type anyone's number.
    const values = { businessId: input.business.id, name: input.name, phone: input.phone, email: input.email || null };
    const [customer] = input.phone
      ? await tx
          .insert(customers)
          .values(values)
          .onConflictDoUpdate({
            target: [customers.businessId, customers.phone],
            // Online this changes nothing; it only makes the existing record come back
            set: input.source === "online" ? { phone: input.phone } : { name: input.name },
          })
          .returning()
      : await tx.insert(customers).values(values).returning();

    const publicToken = randomToken(18);
    const [booking] = await tx
      .insert(bookings)
      .values({
        businessId: input.business.id,
        staffId: chosen,
        serviceId: service.id,
        extraServiceIds: serviceIds.length > 1 ? serviceIds.slice(1) : null,
        customerId: customer.id,
        clientName: input.name,
        clientEmail: input.source === "online" ? values.email : customer.email,
        ipHash,
        startsAt,
        endsAt,
        source: input.source,
        note: input.note || null,
        locale: input.locale ?? null,
        publicToken,
      })
      .returning({ id: bookings.id });
    return { ok: true as const, publicToken, bookingId: booking.id };
  });
}

export async function getBookingByToken(token: string) {
  const d = await db();
  const [row] = await d
    .select({ booking: bookings, business: businesses, service: services, staff })
    .from(bookings)
    .innerJoin(businesses, eq(businesses.id, bookings.businessId))
    .innerJoin(services, eq(services.id, bookings.serviceId))
    .innerJoin(staff, eq(staff.id, bookings.staffId))
    .where(eq(bookings.publicToken, token));
  return row ? (await withAllServices(d, [row]))[0] : null;
}

/** Customer-side cancel from their private link. Only future bookings. Returns the booking's id, or null. */
export async function cancelByToken(token: string): Promise<string | null> {
  const d = await db();
  const now = new Date();
  const rows = await d
    .update(bookings)
    .set({ status: "cancelled", cancelledAt: now })
    .where(and(eq(bookings.publicToken, token), eq(bookings.status, "confirmed"), gt(bookings.startsAt, now)))
    .returning({ id: bookings.id });
  return rows[0]?.id ?? null;
}

export type MoveResult = { ok: true; bookingId: string } | { ok: false; error: "slot_taken" | "time_off" | "invalid" };

/**
 * Moves a confirmed, future booking to a new start (and optionally another
 * person/resource). The client (`by: "client"`) can only pick a time the
 * booking page would offer; the owner only needs the person to be free. The
 * booking's own old time never blocks the move. Its reminder is sent again.
 */
export async function moveBooking(input: {
  business: Business;
  bookingId: string;
  startsAt: Date;
  staffId: string | null;
  by: "client" | "owner";
}): Promise<MoveResult> {
  const d = await db();
  const now = new Date();
  const booking = await d.query.bookings.findFirst({
    where: and(eq(bookings.id, input.bookingId), eq(bookings.businessId, input.business.id)),
  });
  if (!booking || booking.status !== "confirmed" || booking.startsAt <= now) return { ok: false, error: "invalid" };
  const serviceIds = [booking.serviceId, ...(booking.extraServiceIds ?? [])];
  const service = await visitService(d, input.business, serviceIds, false);
  if (!service) return { ok: false, error: "invalid" };

  const startsAt = input.startsAt;
  const endsAt = new Date(startsAt.getTime() + service.durationMinutes * 60_000);
  const date = dateKeyOf(startsAt, input.business.timezone);
  if (input.by === "client") {
    const range = bookableRange(input.business, now);
    if (date < range.first || date > range.last) return { ok: false, error: "invalid" };
  } else if (startsAt <= now) {
    return { ok: false, error: "invalid" };
  }

  return d.transaction(async (tx) => {
    const candidates = await activeStaffIds(tx, input.business.id, input.staffId, input.by === "client" ? serviceIds : undefined);
    let chosen: string | null = null;
    let blockedByTimeOff = false;
    for (const staffId of candidates) {
      await tx.select({ id: staff.id }).from(staff).where(eq(staff.id, staffId)).for("update");
      if (input.by === "client") {
        const day = (await computeSlots(tx, input.business, service, [staffId], date, date, now, booking.id))[date];
        if (day.starts.includes(startsAt.toISOString())) {
          chosen = staffId;
          break;
        }
      } else {
        const busy = await busyFor(tx, input.business.id, [staffId], startsAt, endsAt, booking.id);
        if (fits(startsAt, endsAt, busy, service.capacity, service.id)) {
          chosen = staffId;
          break;
        }
        if (fits(startsAt, endsAt, busy.filter((b) => !b.off), service.capacity, service.id)) blockedByTimeOff = true;
      }
    }
    if (!chosen) return { ok: false as const, error: blockedByTimeOff ? ("time_off" as const) : ("slot_taken" as const) };
    await tx.update(bookings).set({ startsAt, endsAt, staffId: chosen, reminderSentAt: null }).where(eq(bookings.id, booking.id));
    return { ok: true as const, bookingId: booking.id };
  });
}
