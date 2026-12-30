import { Suspense } from "react";
import { PageTransition } from "@/components/PageTransition";
import { and, asc, eq, gt, inArray } from "drizzle-orm";
import { staff, timeOff, workingHours } from "@/db/schema";
import { getDict } from "@/i18n/server";
import { requireEditableBusiness } from "@/lib/server/admin";
import { db } from "@/lib/server/db";
import { addDays, dateKeyOf, formatMinutes, formatTime, minutesOfDay, parseDateKey, todayKey } from "@/lib/time";
import type { Dict, Locale } from "@/i18n/dict";
import { deleteTimeOff, saveStaff, toggleStaff } from "../actions";
import { TimeOffForm } from "./TimeOffForm";
import { CalendarOff, X } from "lucide-react";
import { HoursForm, type DayHours } from "./HoursForm";
import { Box, User } from "lucide-react";
import { SubmitButton } from "@/components/SubmitButton";
import { ContactBlock } from "@/components/ContactBlock";
import { dayDot } from "@/i18n/locales";

export default function StaffPage() {
  return (
    <PageTransition>
      <Suspense fallback={<div className="h-96 rounded-2xl bg-surface-2 animate-pulse" />}>
        <StaffList />
      </Suspense>
    </PageTransition>
  );
}

/** "24. dec – 2. jan", "24. dec 09:00–13:00" or "24. dec 18:00 – 26. dec 09:00", in the business's time. */
function offRange(start: Date, end: Date, tz: string, t: Dict, locale: Locale) {
  const day = (key: string) => {
    const { d, m } = parseDateKey(key);
    return `${d}${dayDot(locale)} ${t.months[m - 1]}`;
  };
  const first = dateKeyOf(start, tz);
  if (minutesOfDay(start, tz) === 0 && minutesOfDay(end, tz) === 0) {
    // Whole days: the end is the start of the next day
    const last = addDays(dateKeyOf(end, tz), -1);
    return first === last ? day(first) : `${day(first)} – ${day(last)}`;
  }
  const last = dateKeyOf(end, tz);
  return first === last
    ? `${day(first)} ${formatTime(start, tz)}–${formatTime(end, tz)}`
    : `${day(first)} ${formatTime(start, tz)} – ${day(last)} ${formatTime(end, tz)}`;
}

async function StaffList() {
  const { business, full } = await requireEditableBusiness();
  const { locale, t } = await getDict();
  const d = await db();
  const members = await d.select().from(staff).where(eq(staff.businessId, business.id)).orderBy(asc(staff.sortOrder), asc(staff.createdAt));
  // Time off that hasn't ended yet, soonest first
  const upcomingOff = await d
    .select()
    .from(timeOff)
    .where(and(eq(timeOff.businessId, business.id), gt(timeOff.endsAt, new Date())))
    .orderBy(asc(timeOff.startsAt));
  const tz = business.timezone;
  const hours = members.length ? await d.select().from(workingHours).where(inArray(workingHours.staffId, members.map((m) => m.id))) : [];

  // Courts and boats are "resources"; a barber or dentist never needs that choice
  const showKind = ["court", "rental", "massage", "fitness"].includes(business.type) || members.some((m) => m.kind === "resource");

  return (
    <div className="max-w-3xl space-y-5 stagger">
      <div>
        <h1 className="display text-[40px]">{t.dash.staffAndResources}</h1>
        {full && showKind && <p className="mt-2 text-sm text-muted">{t.dash.kindHint}</p>}
      </div>
      {members.filter((m) => full || m.active).map((m) => {
        const days: DayHours[] = Array.from({ length: 7 }, (_, i) => {
          const ranges = hours.filter((h) => h.staffId === m.id && h.weekday === i + 1).sort((a, b) => a.startMinute - b.startMinute);
          if (ranges.length === 0) return { open: false, from: "09:00", to: "17:00", breakFrom: "", breakTo: "" };
          const first = ranges[0];
          const last = ranges[ranges.length - 1];
          return {
            open: true,
            from: formatMinutes(first.startMinute),
            to: formatMinutes(last.endMinute),
            breakFrom: ranges.length > 1 ? formatMinutes(first.endMinute) : "",
            breakTo: ranges.length > 1 ? formatMinutes(ranges[1].startMinute) : "",
          };
        });
        return (
          <section key={m.id} className={`card enter transition-opacity duration-300 ${m.active ? "" : "opacity-60"}`}>
            <form action={saveStaff} className="flex items-center gap-2 p-4 border-b border-line/50">
              <input type="hidden" name="id" value={m.id} />
              <span className="grid place-items-center size-10 shrink-0 rounded-full bg-surface text-muted" title={m.kind === "resource" ? t.dash.resource : t.dash.person}>
                {m.kind === "resource" ? <Box className="size-4" /> : <User className="size-4" />}
              </span>
              {full ? (
                <>
                  <input name="name" defaultValue={m.name} required className="input max-w-xs font-medium" aria-label={t.dash.staffName} />
                  <SubmitButton className="btn-secondary btn-sm">{t.common.save}</SubmitButton>
                  {!m.active && <span className="chip bg-surface-2 text-muted animate-pop-in">{t.dash.hiddenHint}</span>}
                  <SubmitButton formAction={toggleStaff.bind(null, m.id, !m.active)} formNoValidate className="btn-ghost btn-sm ml-auto">
                    {m.active ? t.dash.deactivate : t.dash.activate}
                  </SubmitButton>
                </>
              ) : (
                <span className="font-medium break-words min-w-0">{m.name}</span>
              )}
            </form>
            <HoursForm staffId={m.id} days={days} t={{ dash: t.dash, common: t.common, weekdays: t.weekdays }} />
          </section>
        );
      })}
      <section className="card p-4 space-y-4">
        <div className="flex items-start gap-3">
          <span className="grid place-items-center size-10 shrink-0 rounded-full bg-surface text-muted">
            <CalendarOff className="size-4" />
          </span>
          <div>
            <h2 className="font-semibold">{t.dash.timeOff}</h2>
            <p className="text-sm text-muted">{t.dash.timeOffHint}</p>
          </div>
        </div>
        {upcomingOff.length === 0 ? (
          <p className="text-sm text-muted">{t.dash.noTimeOff}</p>
        ) : (
          <ul className="divide-y divide-line/50 rounded-xl border border-line/60">
            {upcomingOff.map((o) => (
              <li key={o.id} className="enter flex items-center gap-3 px-3 py-2.5 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="font-semibold">{o.staffId ? (members.find((m) => m.id === o.staffId)?.name ?? "") : t.dash.wholeBusiness}</span>
                  <span className="text-muted tabular-nums"> · {offRange(o.startsAt, o.endsAt, tz, t, locale)}</span>
                  {o.note && <span className="block text-muted truncate">{o.note}</span>}
                </span>
                <form action={deleteTimeOff.bind(null, o.id)}>
                  <SubmitButton className="close-x grid size-8 place-items-center rounded-full text-muted hover:text-danger hover:bg-danger-soft cursor-pointer" title={t.common.delete} aria-label={t.common.delete}>
                    <X className="size-4" />
                  </SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        )}
        <TimeOffForm
          staff={members.filter((m) => m.active).map((m) => ({ id: m.id, name: m.name }))}
          today={todayKey(tz)}
          t={{ dash: t.dash, common: t.common }}
        />
      </section>
      {full && <form action={saveStaff} className="card p-4 flex flex-wrap gap-2">
        {showKind ? (
          <select name="kind" defaultValue="person" className="input w-auto" aria-label={t.dash.resource}>
            <option value="person">{t.dash.person}</option>
            <option value="resource">{t.dash.resource}</option>
          </select>
        ) : (
          <input type="hidden" name="kind" value="person" />
        )}
        <input name="name" required placeholder={t.dash.staffName} className="input max-w-xs flex-1" />
        <SubmitButton className="btn-primary">{t.dash.addStaff}</SubmitButton>
      </form>}
      {!full && <ContactBlock t={t} />}
    </div>
  );
}
