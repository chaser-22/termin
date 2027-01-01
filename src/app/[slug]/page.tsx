import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageTransition } from "@/components/PageTransition";
import { and, asc, eq, inArray } from "drizzle-orm";
import { businesses, classTimes, serviceStaff, services, staff, workingHours, type BusinessType } from "@/db/schema";
import { getDict } from "@/i18n/server";
import type { Dict } from "@/i18n/dict";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { PageBrand } from "@/components/PageBrand";
import { bookableRange, firstFreeSlot, getBookingByToken } from "@/lib/server/booking";
import { HtmlLang } from "@/components/HtmlLang";
import { formatDateLong } from "@/lib/format";
import { db } from "@/lib/server/db";
import { openStatus, type OpenStatus } from "@/lib/openStatus";
import { addDays, dateKeyOf, formatMinutes, formatTime, isoWeekday, parseDateKey, todayKey } from "@/lib/time";
import { termsFor } from "@/lib/terms";
import { BookingFlow } from "./BookingFlow";
import { DemoPreview } from "./DemoPreview";

// The name shown in the tab and when the link is shared on Viber or Instagram
export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const business = await (await db()).query.businesses.findFirst({ where: eq(businesses.slug, slug), columns: { name: true, city: true, description: true, draft: true } });
  if (!business || business.draft) return {};
  const title = [business.name, business.city].filter(Boolean).join(" · ");
  const description = business.description || undefined;
  return {
    title: business.name,
    // A page's openGraph replaces the site's whole block, image included
    openGraph: { type: "website", siteName: "Termin", title, description, images: ["/opengraph-image"] },
    twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
  };
}

export default function BusinessPage({ params, searchParams }: PageProps<"/[slug]">) {
  return (
    <PageTransition>
      <Suspense fallback={<PageSkeleton />}>
        <BusinessBooking params={params} searchParams={searchParams} />
      </Suspense>
    </PageTransition>
  );
}

async function BusinessBooking({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const { t } = await getDict();
  const d = await db();
  const business = await d.query.businesses.findFirst({ where: eq(businesses.slug, slug) });
  // Unknown address: the not-found page, marked noindex (see ./not-found.tsx)
  // Pre-built pages are seen only through their invite link until claimed
  if (!business || business.draft) notFound();

  // ?preview=1: the example shown inside an industry page. Nothing is saved.
  if (sp.preview === "1") {
    return (
      <DemoPreview t={t.trial}>
        <BookingPage business={business} preview />
      </DemoPreview>
    );
  }
  // ?reschedule=<token>: a client moving their own (future, confirmed) booking
  if (typeof sp.reschedule === "string") {
    const found = await getBookingByToken(sp.reschedule);
    const { booking } = found ?? {};
    if (found && booking && found.business.id === business.id && booking.status === "confirmed" && booking.startsAt > new Date()) {
      const { locale } = await getDict();
      const tz = business.timezone;
      return (
        <BookingPage
          business={business}
          reschedule={{
            token: sp.reschedule,
            serviceId: booking.serviceId,
            extraServiceIds: booking.extraServiceIds ?? [],
            staffId: booking.staffId,
            date: dateKeyOf(booking.startsAt, tz),
            title: t.booking.rescheduleTitle,
            current: t.booking.rescheduleCurrent.replace("{when}", `${formatDateLong(dateKeyOf(booking.startsAt, tz), t, locale)} ${formatTime(booking.startsAt, tz)}`),
            confirm: t.booking.rescheduleConfirm,
            confirming: t.booking.rescheduling,
          }}
        />
      );
    }
  }
  return <BookingPage business={business} />;
}

export type Reschedule = { token: string; serviceId: string; extraServiceIds: string[]; staffId: string; date: string; title: string; current: string; confirm: string; confirming: string };

/** The public booking page for one business. With `displayName` it shows that
 *  name instead (the invitation preview runs on a demo business). */
export async function BookingPage({
  business,
  displayName,
  displayType,
  preview,
  reschedule,
}: {
  business: typeof businesses.$inferSelect;
  displayName?: string;
  displayType?: BusinessType;
  preview?: boolean;
  reschedule?: Reschedule;
}) {
  const { locale, t } = await getDict();
  const terms = termsFor(displayType ?? business.type);
  const d = await db();
  const [serviceRows, staffRows] = await Promise.all([
    d.select().from(services).where(and(eq(services.businessId, business.id), eq(services.active, true))).orderBy(asc(services.sortOrder), asc(services.createdAt)),
    d.select().from(staff).where(and(eq(staff.businessId, business.id), eq(staff.active, true))).orderBy(asc(staff.sortOrder), asc(staff.createdAt)),
  ]);
  const hours = staffRows.length
    ? await d.select().from(workingHours).where(inArray(workingHours.staffId, staffRows.map((s) => s.id)))
    : [];
  const links = serviceRows.length ? await d.select().from(serviceStaff).where(inArray(serviceStaff.serviceId, serviceRows.map((s) => s.id))) : [];
  // Classes run at set times, so they can't be combined with another service
  const classes = serviceRows.length ? await d.select().from(classTimes).where(inArray(classTimes.serviceId, serviceRows.map((s) => s.id))) : [];
  const status = openStatus(hours, business.timezone);
  const firstFree = await firstFreeSlot(business, 7);
  const tz = business.timezone;

  const range = bookableRange(business);
  const days = [];
  for (let key = range.first; key <= range.last; key = addDays(key, 1)) {
    const { m, d: day } = parseDateKey(key);
    days.push({ key, weekday: isoWeekday(key), day, month: m });
  }

  return (
    <div className="flex-1 overflow-x-clip">
      <PageBrand brand={business.brandColor} />
      {!preview && <HtmlLang locale={locale} title={`${displayName ?? business.name} · Termin`} />}

      {!preview && (
        <div className="mx-auto max-w-xl px-4 pt-4 flex justify-end">
          <LanguageSwitch current={locale} />
        </div>
      )}

      {/* Hero: a clearing in the fog */}
      <header className="relative mx-auto max-w-xl px-5 pt-4 pb-8 text-center">
        <div
          aria-hidden
          className="absolute left-1/2 top-6 -z-10 h-48 w-[34rem] max-w-full -translate-x-1/2 rounded-full bg-white/70 blur-3xl dark:bg-white/[0.04]"
        />
        <div className="mx-auto grid place-items-center size-[76px] rounded-full bg-accent text-accent-ink display text-[34px] shadow-[0_0_0_7px_var(--glass),0_18px_36px_-16px_var(--accent)] animate-pop">
          {(displayName ?? business.name).slice(0, 1).toUpperCase()}
        </div>
        <p className="eyebrow mt-6 animate-rise [animation-delay:60ms]">
          {t.businessTypes[displayType ?? business.type].split(" (")[0]}
          {!displayName && business.city ? ` · ${business.city}` : ""}
        </p>
        <h1 className="display mt-2.5 text-balance animate-rise [animation-delay:100ms]" style={{ fontSize: nameSize(displayName ?? business.name) }}>
          {displayName ?? business.name}
        </h1>
        {!displayName && business.description && <p className="mx-auto mt-3 max-w-md text-[15px] text-muted leading-relaxed animate-rise [animation-delay:140ms]">{business.description}</p>}
        <div className="mt-4 flex justify-center animate-rise [animation-delay:160ms]">
          <StatusPill status={status} t={t} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl px-4 pb-36">
        <BookingFlow
          // A fresh flow when switching to or from moving a booking: Next keeps the
          // page alive between visits, and old picks must not carry over
          key={reschedule?.token ?? "new"}
          slug={business.slug}
          timeZone={tz}
          today={todayKey(tz)}
          tomorrow={addDays(todayKey(tz), 1)}
          firstFree={
            firstFree
              ? { serviceId: firstFree.serviceId, iso: firstFree.start.toISOString(), day: dateKeyOf(firstFree.start, tz), time: formatTime(firstFree.start, tz) }
              : null
          }
          services={serviceRows.map((s) => ({
            id: s.id,
            name: s.name,
            durationMinutes: s.durationMinutes,
            priceCents: s.priceCents,
            capacity: s.capacity,
            scheduled: classes.some((c) => c.serviceId === s.id),
            // Empty means every person/resource does it
            staffIds: links.filter((l) => l.serviceId === s.id).map((l) => l.staffId),
          }))}
          staff={staffRows.map((s) => ({
            id: s.id,
            name: s.name,
            kind: s.kind,
            weekdays: [...new Set(hours.filter((h) => h.staffId === s.id).map((h) => h.weekday))],
          }))}
          days={days}
          reschedule={reschedule}
          t={{ book: { ...t.book, chooseStaff: terms.whoQuestion[locale], anyStaff: terms.anyone[locale] }, common: t.common, weekdaysShort: t.weekdaysShort, months: t.months }}
        />
      </main>
    </div>
  );
}

/** Fit the longest word of the name on one line: Syne is wide, so long words get smaller type. */
function nameSize(name: string): string {
  const longest = Math.max(...name.split(/\s+/).map((w) => w.length), 1);
  return `min(48px, calc((min(100vw, 576px) - 48px) / ${(longest * 0.9).toFixed(2)}))`;
}

function StatusPill({ status, t }: { status: OpenStatus; t: Dict }) {
  if (status.open) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full bg-glass border border-[var(--glass-border)] backdrop-blur-md px-3.5 py-1.5 text-sm font-semibold text-ok">
        <span className="size-1.5 rounded-full bg-ok animate-pulse-dot" />
        {t.book.openNow} · {t.book.until} {formatMinutes(status.until)}
      </span>
    );
  }
  let when = "";
  if (status.opensDate) {
    const time = formatMinutes(status.opensAt);
    when =
      status.inDays === 0
        ? `${t.book.opensToday} ${time}`
        : status.inDays === 1
          ? `${t.book.opensTomorrow} ${time}`
          : `${t.book.opensOn} ${t.weekdays[isoWeekday(status.opensDate) - 1].toLowerCase()} ${time}`;
  }
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-glass border border-[var(--glass-border)] backdrop-blur-md px-3.5 py-1.5 text-sm font-medium text-muted">
      <span className="size-1.5 rounded-full bg-muted/60" />
      {t.book.closedNow}
      {when && ` · ${when}`}
    </span>
  );
}

function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-xl px-5 pt-16 animate-pulse flex flex-col items-center gap-5">
      <div className="size-[76px] rounded-full bg-surface-2" />
      <div className="h-10 w-60 rounded-xl bg-surface-2" />
      <div className="h-8 w-44 rounded-full bg-surface-2" />
      <div className="mt-4 grid w-full grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-3xl bg-surface-2" />
        ))}
      </div>
    </div>
  );
}
