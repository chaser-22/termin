import "server-only";
import { and, eq, gt, inArray, isNotNull, isNull, ne, or, sql, type SQL } from "drizzle-orm";
import { bookings, businesses, customers, services, staff, users } from "@/db/schema";
import { DICTS, type Dict, type Locale } from "@/i18n/dict";
import { asBooked } from "@/lib/client";
import { formatDateLong } from "@/lib/format";
import { addDays, dateKeyOf, formatTime, todayKey } from "@/lib/time";
import { withAllServices } from "./booking";
import { db } from "./db";
import { emailEnabled, sendEmail } from "./email";
import { sendSms, smsEnabled } from "./sms";

/** "sjutra 11:00", or "Četvrtak, 22. okt 11:00" further out. */
function whenShort(start: Date, timeZone: string, t: Dict, locale: Locale, now: Date) {
  const key = dateKeyOf(start, timeZone);
  const today = todayKey(timeZone, now);
  const day =
    key === today ? t.common.today.toLowerCase()
    : key === addDays(today, 1) ? t.common.tomorrow.toLowerCase()
    : formatDateLong(key, t, locale);
  return `${day} ${formatTime(start, timeZone)}`;
}

function whenLong(start: Date, timeZone: string, t: Dict, locale: Locale) {
  return `${formatDateLong(dateKeyOf(start, timeZone), t, locale)} ${formatTime(start, timeZone)}`;
}

/** Bookings with everything an email about them needs. */
async function bookingDetails(ids: string[]) {
  if (ids.length === 0) return [];
  const d = await db();
  const rows = await d
    .select({ booking: bookings, business: businesses, service: services, staff, customer: customers, ownerEmail: users.email })
    .from(bookings)
    .innerJoin(businesses, eq(businesses.id, bookings.businessId))
    .innerJoin(users, eq(users.id, businesses.ownerId))
    .innerJoin(services, eq(services.id, bookings.serviceId))
    .innerJoin(staff, eq(staff.id, bookings.staffId))
    .innerJoin(customers, eq(customers.id, bookings.customerId))
    .where(inArray(bookings.id, ids));
  return (await withAllServices(d, rows)).map((row) => ({ ...row, customer: asBooked(row.booking, row.customer) }));
}

/** Emails the owner about a new online booking, with a link to it in the calendar. */
export async function notifyOwner(bookingId: string, origin: string) {
  const [row] = await bookingDetails([bookingId]);
  if (!row) return;
  const { booking, business, service, customer } = row;
  // Owners don't store a language yet; they're local, so Montenegrin
  const locale: Locale = "me";
  const t = DICTS[locale];
  const tz = business.timezone;
  const lines = [
    ...detailLines(row, t, locale),
    booking.note ? `${t.notify.note}: ${booking.note}` : "",
  ].filter(Boolean);
  await sendEmail({
    to: row.ownerEmail,
    subject: `${t.notify.newBooking}: ${customer.name} · ${service.name} · ${whenShort(booking.startsAt, tz, t, locale, new Date())}`,
    text: `${t.notify.newBooking}\n\n${lines.join("\n")}\n\n${t.notify.openInCalendar}\n${calendarLink(origin, booking.startsAt, tz, booking.id)}\n`,
  });
}

type Details = Awaited<ReturnType<typeof bookingDetails>>[number];

function detailLines({ booking, business, service, staff: person, customer }: Details, t: Dict, locale: Locale) {
  return [
    `${t.notify.client}: ${customer.name}`,
    customer.phone ? `${t.notify.phone}: ${customer.phone}` : "",
    `${t.booking.service}: ${service.name}`,
    `${t.booking.staff}: ${person.name}`,
    `${t.booking.when}: ${whenLong(booking.startsAt, business.timezone, t, locale)}`,
  ].filter(Boolean);
}

const calendarLink = (origin: string, start: Date, tz: string, id: string) => `${origin}/dashboard?date=${dateKeyOf(start, tz)}&b=${id}`;

/**
 * Tells the owner a client cancelled or moved their booking from their link,
 * so the freed or changed time doesn't come as a surprise. `was` is the old
 * start of a moved booking.
 */
export async function notifyOwnerOfClientChange(bookingId: string, origin: string, change: "cancelled" | "moved", was?: Date) {
  const [row] = await bookingDetails([bookingId]);
  if (!row) return;
  const locale: Locale = "me";
  const t = DICTS[locale];
  const tz = row.business.timezone;
  const title = change === "cancelled" ? t.notify.clientCancelled : t.notify.clientMoved;
  const lines = [...detailLines(row, t, locale), was ? `${t.notify.previously}: ${whenLong(was, tz, t, locale)}` : ""].filter(Boolean);
  await sendEmail({
    to: row.ownerEmail,
    subject: `${title}: ${row.customer.name} · ${row.service.name} · ${whenShort(was && change === "cancelled" ? was : row.booking.startsAt, tz, t, locale, new Date())}`,
    text: `${title}\n\n${lines.join("\n")}\n\n${t.notify.openInCalendar}\n${calendarLink(origin, row.booking.startsAt, tz, row.booking.id)}\n`,
  });
}

/** What the business did with a booking that its client should hear about */
export type ClientChange = "moved" | "cancelled" | "restored";

/**
 * Tells the client the business moved, cancelled or restored their booking: by
 * email when they left one, otherwise by SMS (when SMS is on). Returns whether
 * a message went out.
 */
export async function notifyClient(bookingId: string, origin: string, change: ClientChange): Promise<boolean> {
  const [row] = await bookingDetails([bookingId]);
  if (!row) return false;
  const { booking, business, service, staff: person, customer } = row;
  const locale: Locale = booking.locale ?? "me";
  const t = DICTS[locale];
  const tz = business.timezone;
  const n = t.notify;
  // A cancelled booking's own page has nothing left to do, so link to booking again
  const text = {
    moved: { title: n.movedTitle, body: n.movedBody, action: n.movedLink, sms: n.smsMoved, link: `${origin}/booking/${booking.publicToken}` },
    cancelled: { title: n.cancelledTitle, body: n.cancelledBody, action: n.cancelledLink, sms: n.smsCancelled, link: `${origin}/${business.slug}` },
    restored: { title: n.restoredTitle, body: n.restoredBody, action: n.movedLink, sms: n.smsRestored, link: `${origin}/booking/${booking.publicToken}` },
  }[change];
  if (customer.email) {
    return sendEmail({
      to: customer.email,
      subject: `${text.title}: ${service.name} ${whenShort(booking.startsAt, tz, t, locale, new Date())} · ${business.name}`,
      text: `${text.body}\n\n${business.name}\n${service.name} · ${person.name}\n${whenLong(booking.startsAt, tz, t, locale)}\n\n${text.action}\n${text.link}\n`,
    });
  }
  if (!customer.phone) return false;
  return sendSms({
    to: customer.phone,
    text: text.sms
      .replace("{business}", business.name)
      .replace("{when}", whenShort(booking.startsAt, tz, t, locale, new Date()))
      .replace("{link}", text.link),
  });
}

/**
 * Marks the bookings due a reminder and returns their ids: confirmed, still to
 * come, on tomorrow's date (or today's, if a run missed them), and booked before
 * that day (a same-day booking already has its confirmation). Reminders go out
 * once a day (vercel.json), so it's the date that counts: a 24-hour window would
 * only reach tomorrow evening's clients a couple of hours before. Clients need an
 * email, or, when SMS is on, just their phone (every client has one). The mark is
 * set in the same statement, so a booking is only ever claimed once, even when
 * two runs overlap.
 */
export async function claimDueReminders(now = new Date(), withSms = smsEnabled()): Promise<string[]> {
  const d = await db();
  // Calendar dates as the business reads them, not as the server does
  const dateAt = (at: SQL | typeof bookings.startsAt | typeof bookings.createdAt) => sql`(${at} at time zone ${businesses.timezone})::date`;
  const tomorrow = sql`${dateAt(sql`${now.toISOString()}::timestamptz`)} + 1`;
  // The same rule as asBooked: this booking's email, or the record's for older ones
  const email = sql<string | null>`case when ${bookings.clientName} is null then ${customers.email} else ${bookings.clientEmail} end`;
  const due = d
    .select({ id: bookings.id })
    .from(bookings)
    .innerJoin(customers, eq(customers.id, bookings.customerId))
    .innerJoin(businesses, eq(businesses.id, bookings.businessId))
    .where(
      and(
        eq(bookings.status, "confirmed"),
        isNull(bookings.reminderSentAt),
        gt(bookings.startsAt, now),
        sql`${dateAt(bookings.startsAt)} <= ${tomorrow}`,
        sql`${dateAt(bookings.createdAt)} < ${dateAt(bookings.startsAt)}`,
        // Someone to reach: an email, or a phone when SMS is on (walk-ins may have neither)
        withSms
          ? or(and(isNotNull(email), ne(email, "")), isNotNull(customers.phone))
          : and(isNotNull(email), ne(email, "")),
      ),
    );
  const rows = await d
    .update(bookings)
    .set({ reminderSentAt: now })
    .where(and(inArray(bookings.id, due), isNull(bookings.reminderSentAt)))
    .returning({ id: bookings.id });
  return rows.map((r) => r.id);
}

/**
 * Sends the due client reminders: by email when the client left one, otherwise
 * by SMS (when SMS is on). Returns how many were sent (or logged, without a
 * provider).
 */
export async function sendDueReminders(origin: string, now = new Date(), withSms = smsEnabled()): Promise<number> {
  const rows = await bookingDetails(await claimDueReminders(now, withSms));
  let sent = 0;
  for (const { booking, business, service, staff: person, customer } of rows) {
    const locale: Locale = booking.locale ?? "me";
    const t = DICTS[locale];
    const tz = business.timezone;
    if (!customer.email) {
      if (!customer.phone) continue;
      // Short, so it fits in one or two SMS
      const ok = await sendSms({
        to: customer.phone,
        text: t.notify.smsReminder
          .replace("{business}", business.name)
          .replace("{service}", service.name)
          .replace("{when}", whenShort(booking.startsAt, tz, t, locale, now))
          .replace("{link}", `${origin}/booking/${booking.publicToken}`),
      });
      if (ok || !smsEnabled()) sent++;
      else await (await db()).update(bookings).set({ reminderSentAt: null }).where(eq(bookings.id, booking.id));
      continue;
    }
    const ok = await sendEmail({
      to: customer.email,
      subject: `${t.notify.reminder}: ${service.name} ${whenShort(booking.startsAt, tz, t, locale, now)} · ${business.name}`,
      text: `${t.notify.reminderBody}\n\n${business.name}\n${service.name} · ${person.name}\n${whenLong(booking.startsAt, tz, t, locale)}\n${[business.address, business.city].filter(Boolean).join(", ")}\n\n${t.notify.reminderCancel}\n${origin}/booking/${booking.publicToken}\n`,
    });
    if (ok || !emailEnabled()) sent++;
    // The provider refused it: unmark, so the next run tries again
    else await (await db()).update(bookings).set({ reminderSentAt: null }).where(eq(bookings.id, booking.id));
  }
  return sent;
}
