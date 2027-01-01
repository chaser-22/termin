"use server";

import { and, eq, gt, lt, ne } from "drizzle-orm";
import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { BOOKING_STATUSES, BUSINESS_TYPES, bookings, businesses, classTimes, customers, serviceStaff, services, staff, timeOff, workingHours } from "@/db/schema";
import { getLocale } from "@/i18n/server";
import { requireBusiness, requireUser } from "@/lib/server/auth";
import { createBooking, moveBooking } from "@/lib/server/booking";
import { notifyClient } from "@/lib/server/notify";
import { asBooked } from "@/lib/client";
import { smsEnabled } from "@/lib/server/sms";
import { emailEnabled } from "@/lib/server/email";
import { appOrigin } from "@/lib/server/url";
import { db } from "@/lib/server/db";
import { isAdminEmail, requireEditableBusiness } from "@/lib/server/admin";
import { createBusinessWithDefaults, isValidSlug, trialEnd, uniqueSlug } from "@/lib/server/setup";
import { isBrandKey } from "@/lib/brand";
import { normalizePhone } from "@/lib/phone";
import { RESERVED_SLUGS } from "@/lib/slug";
import { addDays, dateKeyOf, isDateKey, localToInstant, parseTime, todayKey } from "@/lib/time";

/** `count`: bookings already in a new time off; `notified`: the client was told about a change */
export type FormState = { ok?: boolean; error?: string; count?: number; notified?: boolean } | null;

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const optional = (v: string) => (v === "" ? null : v);

// ---------------------------------------------------------------- setup

export async function setupBusiness(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const d = await db();
  const existing = await d.query.businesses.findFirst({ where: eq(businesses.ownerId, user.id) });
  if (existing) redirect("/dashboard");
  // Only the founder creates a business by hand; owners get theirs through an invite
  if (!isAdminEmail(user.email)) redirect("/dashboard/setup");

  const parsed = z
    .object({ name: z.string().min(2).max(80), type: z.enum(BUSINESS_TYPES), city: z.string().max(60) })
    .safeParse({ name: str(fd, "name"), type: str(fd, "type"), city: str(fd, "city") });
  if (!parsed.success) return { error: "invalid" };

  const slug = await uniqueSlug(d, parsed.data.name);

  await createBusinessWithDefaults(d, {
    ownerId: user.id,
    ownerName: user.name || parsed.data.name,
    name: parsed.data.name,
    slug,
    type: parsed.data.type,
    trialEndsAt: trialEnd(),
    city: optional(parsed.data.city),
    locale: await getLocale(),
  });
  revalidatePath("/", "layout");
  // The form does a full page load to /dashboard: the browser may hold a copy of
  // /dashboard prefetched before the business existed, which redirects back here.
  return { ok: true };
}

// ---------------------------------------------------------------- bookings

export async function createDashboardBooking(_prev: FormState, fd: FormData): Promise<FormState> {
  const { business } = await requireBusiness();
  const date = str(fd, "date");
  const minutes = parseTime(str(fd, "time"));
  const rawPhone = str(fd, "phone");
  const phone = rawPhone ? normalizePhone(rawPhone) : null;
  const name = str(fd, "name");
  const source = str(fd, "source") === "phone" ? "phone" : "walk_in";
  const ids = z.object({ serviceId: z.uuid(), staffId: z.uuid() }).safeParse({ serviceId: str(fd, "serviceId"), staffId: str(fd, "staffId") });
  if (!ids.success || !isDateKey(date) || minutes === null || name.length < 1) return { error: "invalid" };
  // Someone who walks in may not give a number; a phone booking always has one
  if (rawPhone ? !phone : source === "phone") return { error: "phone" };

  const result = await createBooking({
    business,
    serviceId: ids.data.serviceId,
    staffId: ids.data.staffId,
    startsAt: localToInstant(date, minutes, business.timezone),
    name,
    phone,
    note: optional(str(fd, "note")),
    source,
  });
  if (!result.ok) return { error: result.error === "slot_taken" ? "conflict" : result.error === "time_off" ? "timeOff" : "invalid" };
  refresh();
  return { ok: true };
}

/** Owner moves a booking to another time or person; the client hears about it. */
export async function moveDashboardBooking(_prev: FormState, fd: FormData): Promise<FormState> {
  const { business } = await requireBusiness();
  const date = str(fd, "date");
  const minutes = parseTime(str(fd, "time"));
  const ids = z.object({ bookingId: z.uuid(), staffId: z.uuid() }).safeParse({ bookingId: str(fd, "bookingId"), staffId: str(fd, "staffId") });
  if (!ids.success || !isDateKey(date) || minutes === null) return { error: "invalid" };
  const result = await moveBooking({
    business,
    bookingId: ids.data.bookingId,
    startsAt: localToInstant(date, minutes, business.timezone),
    staffId: ids.data.staffId,
    by: "owner",
  });
  if (!result.ok) return { error: result.error === "slot_taken" ? "conflict" : result.error === "time_off" ? "timeOff" : "invalid" };
  const notified = await reachable(result.bookingId);
  const origin = await appOrigin();
  after(() => notifyClient(result.bookingId, origin, "moved"));
  refresh();
  return { ok: true, notified };
}

/** Whether a message can reach this booking's client, so the owner knows to call them otherwise */
async function reachable(bookingId: string) {
  const [row] = await (await db())
    .select({ booking: bookings, customer: customers })
    .from(bookings)
    .innerJoin(customers, eq(customers.id, bookings.customerId))
    .where(eq(bookings.id, bookingId));
  if (!row) return false;
  const who = asBooked(row.booking, row.customer);
  return who.email ? emailEnabled() : !!who.phone && smsEnabled();
}

// ---------------------------------------------------------------- time off

/** Adds time off for one person/resource, or (staffId empty) the whole business. */
export async function addTimeOff(_prev: FormState, fd: FormData): Promise<FormState> {
  const { business } = await requireEditableBusiness();
  const tz = business.timezone;
  const from = str(fd, "from");
  const to = str(fd, "to") || from;
  const allDay = fd.get("allDay") === "on";
  const staffId = str(fd, "staffId");
  const note = optional(str(fd, "note").slice(0, 120));
  if (!isDateKey(from) || !isDateKey(to)) return { error: "invalid" };
  const fromMin = allDay ? 0 : parseTime(str(fd, "fromTime"));
  const toMin = allDay ? 0 : parseTime(str(fd, "toTime"));
  if (fromMin === null || toMin === null) return { error: "invalid" };
  const startsAt = localToInstant(from, fromMin, tz);
  // All day runs to the start of the day after the last one
  const endsAt = allDay ? localToInstant(addDays(to, 1), 0, tz) : localToInstant(to, toMin, tz);
  if (endsAt <= startsAt || endsAt.getTime() - startsAt.getTime() > 366 * 86_400_000) return { error: "invalid" };

  const d = await db();
  if (staffId) {
    const member = await d.query.staff.findFirst({ where: and(eq(staff.id, staffId), eq(staff.businessId, business.id)) });
    if (!member) return { error: "invalid" };
  }
  await d.insert(timeOff).values({ businessId: business.id, staffId: staffId || null, startsAt, endsAt, note });
  // Bookings already in the period aren't touched; the owner is told how many there are
  const count = await d.$count(
    bookings,
    and(
      eq(bookings.businessId, business.id),
      eq(bookings.status, "confirmed"),
      staffId ? eq(bookings.staffId, staffId) : undefined,
      lt(bookings.startsAt, endsAt),
      gt(bookings.endsAt, startsAt),
    ),
  );
  refresh();
  return { ok: true, count };
}

export async function deleteTimeOff(id: string) {
  const { business } = await requireEditableBusiness();
  if (!z.uuid().safeParse(id).success) return;
  await (await db()).delete(timeOff).where(and(eq(timeOff.id, id), eq(timeOff.businessId, business.id)));
  refresh();
}

export async function setBookingStatus(bookingId: string, status: string): Promise<FormState> {
  const { business } = await requireBusiness();
  const parsed = z.enum(BOOKING_STATUSES).safeParse(status);
  if (!parsed.success) return { error: "invalid" };
  const d = await db();
  // Set when the client has to hear about it: a booking still to come, cancelled or brought back
  let change = null as "cancelled" | "restored" | null;
  const result = await d.transaction(async (tx) => {
    const booking = await tx.query.bookings.findFirst({ where: and(eq(bookings.id, bookingId), eq(bookings.businessId, business.id)) });
    if (!booking) return { error: "invalid" };
    // Nobody has attended, or missed, a day that hasn't come yet
    if ((parsed.data === "completed" || parsed.data === "no_show") && dateKeyOf(booking.startsAt, business.timezone) > todayKey(business.timezone)) {
      return { error: "invalid" };
    }
    // Un-cancelling takes the time back, so it must still be free
    if (booking.status === "cancelled" && parsed.data !== "cancelled") {
      await tx.select({ id: staff.id }).from(staff).where(eq(staff.id, booking.staffId)).for("update");
      const clash = await tx.query.bookings.findFirst({
        where: and(
          eq(bookings.staffId, booking.staffId),
          ne(bookings.id, booking.id),
          ne(bookings.status, "cancelled"),
          lt(bookings.startsAt, booking.endsAt),
          gt(bookings.endsAt, booking.startsAt),
        ),
      });
      if (clash) return { error: "restoreConflict" };
    }
    await tx
      .update(bookings)
      .set({ status: parsed.data, cancelledAt: parsed.data === "cancelled" ? new Date() : null })
      .where(eq(bookings.id, booking.id));
    const wasCancelled = booking.status === "cancelled";
    if (booking.startsAt > new Date() && wasCancelled !== (parsed.data === "cancelled")) change = wasCancelled ? "restored" : "cancelled";
    return { ok: true };
  });
  if (!result.ok) return result;
  refresh();
  if (!change) return result;
  const told = change;
  const notified = await reachable(bookingId);
  const origin = await appOrigin();
  after(() => notifyClient(bookingId, origin, told));
  return { ...result, notified };
}

// ---------------------------------------------------------------- services

export async function saveService(fd: FormData) {
  const { business, full } = await requireEditableBusiness();
  const id = str(fd, "id");
  const priceRaw = str(fd, "price").replace(",", ".");
  const price = priceRaw === "" ? null : Math.round(Number(priceRaw) * 100);
  if (price !== null && (!Number.isFinite(price) || price < 0)) return;
  const d = await db();

  // An owner changes the price of an existing service and nothing else
  if (!full) {
    if (!id) return;
    await d.update(services).set({ priceCents: price }).where(and(eq(services.id, id), eq(services.businessId, business.id)));
    refresh();
    return;
  }

  const name = str(fd, "name");
  const duration = Number(str(fd, "duration"));
  const capacityRaw = str(fd, "capacity");
  const capacity = capacityRaw === "" ? 1 : Number(capacityRaw);
  if (!name || !Number.isInteger(duration) || duration < 5 || duration > 600) return;
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 200) return;

  if (id) {
    await d
      .update(services)
      .set({ name, durationMinutes: duration, priceCents: price, capacity })
      .where(and(eq(services.id, id), eq(services.businessId, business.id)));
  } else {
    const count = await d.$count(services, eq(services.businessId, business.id));
    await d.insert(services).values({ businessId: business.id, name, durationMinutes: duration, priceCents: price, capacity, sortOrder: count });
  }
  refresh();
}

export async function addClassTime(serviceId: string, fd: FormData) {
  const { business, full } = await requireEditableBusiness();
  if (!full) return;
  const weekday = Number(str(fd, "weekday"));
  const minute = parseTime(str(fd, "time"));
  const staffId = str(fd, "staffId");
  if (!Number.isInteger(weekday) || weekday < 1 || weekday > 7 || minute === null) return;
  const d = await db();
  const [service, member] = await Promise.all([
    d.query.services.findFirst({ where: and(eq(services.id, serviceId), eq(services.businessId, business.id)) }),
    d.query.staff.findFirst({ where: and(eq(staff.id, staffId), eq(staff.businessId, business.id)) }),
  ]);
  if (!service || !member) return;
  await d.insert(classTimes).values({ serviceId, staffId, weekday, startMinute: minute });
  refresh();
}

export async function removeClassTime(id: string) {
  const { business, full } = await requireEditableBusiness();
  if (!full) return;
  const d = await db();
  const row = await d
    .select({ id: classTimes.id })
    .from(classTimes)
    .innerJoin(services, eq(services.id, classTimes.serviceId))
    .where(and(eq(classTimes.id, id), eq(services.businessId, business.id)));
  if (row.length) await d.delete(classTimes).where(eq(classTimes.id, id));
  refresh();
}

export async function toggleService(id: string, active: boolean) {
  const { business, full } = await requireEditableBusiness();
  if (!full) return;
  const d = await db();
  await d.update(services).set({ active }).where(and(eq(services.id, id), eq(services.businessId, business.id)));
  refresh();
}

// ---------------------------------------------------------------- staff

export async function saveStaff(fd: FormData) {
  const { business, full } = await requireEditableBusiness();
  if (!full) return;
  const name = str(fd, "name");
  if (!name) return;
  const kind = str(fd, "kind") === "resource" ? "resource" : "person";
  const d = await db();
  const id = str(fd, "id");
  if (id) {
    await d.update(staff).set({ name }).where(and(eq(staff.id, id), eq(staff.businessId, business.id)));
  } else {
    const count = await d.$count(staff, eq(staff.businessId, business.id));
    await d.transaction(async (tx) => {
      const [member] = await tx.insert(staff).values({ businessId: business.id, name, kind, sortOrder: count }).returning();
      // Copy the owner's (first staff member's) hours as a starting point
      const first = await tx.query.staff.findFirst({ where: and(eq(staff.businessId, business.id)), orderBy: (s, { asc }) => [asc(s.sortOrder), asc(s.createdAt)] });
      if (first && first.id !== member.id) {
        const hours = await tx.select().from(workingHours).where(eq(workingHours.staffId, first.id));
        if (hours.length) await tx.insert(workingHours).values(hours.map((h) => ({ staffId: member.id, weekday: h.weekday, startMinute: h.startMinute, endMinute: h.endMinute })));
      }
    });
  }
  refresh();
}

/**
 * Turns one person/resource on or off for a service. "No links" means everyone,
 * so the first change starts from everyone, and getting back to everyone clears the links.
 */
export async function setServiceStaff(serviceId: string, staffId: string, enabled: boolean) {
  const { business, full } = await requireEditableBusiness();
  if (!full) return;
  const d = await db();
  const service = await d.query.services.findFirst({ where: and(eq(services.id, serviceId), eq(services.businessId, business.id)) });
  if (!service) return;
  const all = (await d.select({ id: staff.id }).from(staff).where(and(eq(staff.businessId, business.id), eq(staff.active, true)))).map((r) => r.id);
  if (!all.includes(staffId)) return;
  const links = (await d.select({ id: serviceStaff.staffId }).from(serviceStaff).where(eq(serviceStaff.serviceId, serviceId))).map((r) => r.id);
  const current = new Set(links.length ? links : all);
  if (enabled) current.add(staffId);
  else current.delete(staffId);
  if (current.size === 0) return; // a service must stay bookable by someone
  await d.transaction(async (tx) => {
    await tx.delete(serviceStaff).where(eq(serviceStaff.serviceId, serviceId));
    const everyone = all.every((id) => current.has(id));
    if (!everyone) await tx.insert(serviceStaff).values([...current].map((id) => ({ serviceId, staffId: id })));
  });
  refresh();
}

export async function toggleStaff(id: string, active: boolean) {
  const { business, full } = await requireEditableBusiness();
  if (!full) return;
  const d = await db();
  await d.update(staff).set({ active }).where(and(eq(staff.id, id), eq(staff.businessId, business.id)));
  refresh();
}

/** Form fields per weekday w (1–7): open-w, from-w, to-w, and optional break bfrom-w / bto-w. */
export async function saveHours(_prev: FormState, fd: FormData): Promise<FormState> {
  const { business } = await requireEditableBusiness();
  const staffId = str(fd, "staffId");
  const d = await db();
  const member = await d.query.staff.findFirst({ where: and(eq(staff.id, staffId), eq(staff.businessId, business.id)) });
  if (!member) return { error: "invalid" };

  const rows: { staffId: string; weekday: number; startMinute: number; endMinute: number }[] = [];
  for (let w = 1; w <= 7; w++) {
    if (fd.get(`open-${w}`) !== "on") continue;
    const from = parseTime(str(fd, `from-${w}`));
    const to = parseTime(str(fd, `to-${w}`));
    if (from === null || to === null || to <= from) return { error: "invalid" };
    const bFrom = parseTime(str(fd, `bfrom-${w}`));
    const bTo = parseTime(str(fd, `bto-${w}`));
    if (bFrom !== null && bTo !== null && bFrom > from && bTo < to && bTo > bFrom) {
      rows.push({ staffId, weekday: w, startMinute: from, endMinute: bFrom });
      rows.push({ staffId, weekday: w, startMinute: bTo, endMinute: to });
    } else {
      rows.push({ staffId, weekday: w, startMinute: from, endMinute: to });
    }
  }
  await d.transaction(async (tx) => {
    await tx.delete(workingHours).where(eq(workingHours.staffId, staffId));
    if (rows.length) await tx.insert(workingHours).values(rows);
  });
  refresh();
  return { ok: true };
}

// ---------------------------------------------------------------- settings

export async function saveSettings(_prev: FormState, fd: FormData): Promise<FormState> {
  const { business, full } = await requireEditableBusiness();
  if (!full) return { error: "invalid" };
  const slug = str(fd, "slug").toLowerCase();
  // Reserved words (login, dashboard…) are well-formed, so say "taken", not "bad characters"
  if (RESERVED_SLUGS.has(slug)) return { error: "slugTaken" };
  if (!isValidSlug(slug)) return { error: "slug" };
  const d = await db();
  if (slug !== business.slug) {
    const taken = await d.query.businesses.findFirst({ where: eq(businesses.slug, slug) });
    if (taken) return { error: "slugTaken" };
  }
  const int = (key: string, min: number, max: number, fallback: number) => {
    const n = Number(str(fd, key));
    return Number.isInteger(n) && n >= min && n <= max ? n : fallback;
  };
  const type = z.enum(BUSINESS_TYPES).safeParse(str(fd, "type"));
  const name = str(fd, "name");
  if (name.length < 2) return { error: "invalid" };

  await d
    .update(businesses)
    .set({
      name,
      slug,
      type: type.success ? type.data : business.type,
      phone: optional(str(fd, "phone")),
      address: optional(str(fd, "address")),
      city: optional(str(fd, "city")),
      description: optional(str(fd, "description").slice(0, 300)),
      minNoticeMinutes: int("minNotice", 0, 7 * 24 * 60, business.minNoticeMinutes),
      maxDaysAhead: int("maxDays", 1, 365, business.maxDaysAhead),
      slotStepMinutes: int("slotStep", 5, 120, business.slotStepMinutes),
      brandColor: isBrandKey(str(fd, "brandColor")) ? str(fd, "brandColor") : business.brandColor,
    })
    .where(eq(businesses.id, business.id));
  refresh();
  return { ok: true };
}

// ---------------------------------------------------------------- first-day checklist and trial

/** Ticks a checklist step the first time it really happens. */
export async function markOnboarding(step: "services" | "shared") {
  const { business, managing } = await requireEditableBusiness();
  // Your visit must not tick the owner's checklist
  if (managing) return;
  const d = await db();
  const now = new Date();
  if (step === "services" && !business.servicesSeenAt) await d.update(businesses).set({ servicesSeenAt: now }).where(eq(businesses.id, business.id));
  if (step === "shared" && !business.linkSharedAt) await d.update(businesses).set({ linkSharedAt: now }).where(eq(businesses.id, business.id));
  revalidatePath("/dashboard");
}

/** "Continue with Termin": recorded for a manual follow-up. Nothing is charged. */
export async function requestContinue() {
  const { business } = await requireBusiness();
  const d = await db();
  if (!business.continueRequestedAt) await d.update(businesses).set({ continueRequestedAt: new Date() }).where(eq(businesses.id, business.id));
  console.info(`[termin] continue requested: ${business.name} (/${business.slug})`);
}
