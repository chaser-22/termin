"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock } from "lucide-react";
import type { Dict } from "@/i18n/dict";
import { submitKeepingValues } from "@/lib/form";
import { moveDashboardBooking, type FormState } from "./actions";

type Props = {
  bookingId: string;
  date: string;
  time: string;
  staffId: string;
  staff: { id: string; name: string }[];
  t: Pick<Dict, "dash" | "common">;
};

/** "Move" in the booking panel: a new date, time or person. The calendar then follows the booking. */
export function MoveBooking({ bookingId, date, time, staffId, staff, t }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [newDate, setNewDate] = useState(date);
  const [state, action, pending] = useActionState<FormState, FormData>(moveDashboardBooking, null);
  // Close the panel once a move has gone through
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state?.ok) setOpen(false);
  }
  // Moved to another day: show that day, with the booking still open
  useEffect(() => {
    if (state?.ok && newDate !== date) router.replace(`/dashboard?date=${newDate}&b=${bookingId}`, { scroll: false });
  }, [state, newDate, date, bookingId, router]);

  const error = state?.error === "conflict" ? t.dash.conflict : state?.error === "timeOff" ? t.dash.timeOffBlocked : state?.error ? t.common.error : null;

  return (
    <div className="space-y-2">
      {state?.ok && (
        <p key={String(state.notified)} className="rounded-lg bg-ok-soft text-ok text-sm px-3 py-2 animate-pop-in">
          {t.dash.moved} {state.notified ? t.dash.clientNotified : t.dash.tellClient}
        </p>
      )}
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="btn-secondary btn-sm w-full">
        <CalendarClock className="size-4" /> {t.dash.move}
      </button>
      <div className="fold" data-open={open ? "" : undefined}>
        <div className="-m-1 p-1">
          <form action={action} onSubmit={submitKeepingValues(action)} className="pt-1 space-y-2">
            <input type="hidden" name="bookingId" value={bookingId} />
            <p className="label mb-0">{t.dash.moveTitle}</p>
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <input name="date" type="date" required value={newDate} onChange={(e) => setNewDate(e.target.value)} className="input h-10 tabular-nums" aria-label={t.dash.date} />
              <input name="time" type="time" step={300} required defaultValue={time} className="input h-10 w-28 tabular-nums" aria-label={t.dash.time} />
            </div>
            {staff.length > 1 ? (
              <select name="staffId" defaultValue={staffId} className="input h-10">
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            ) : (
              <input type="hidden" name="staffId" value={staffId} />
            )}
            {error && <p key={state?.error} className="text-sm text-danger animate-pop-in">{error}</p>}
            <button className="btn-primary btn-sm w-full" disabled={pending}>
              {pending && <span className="spinner" aria-hidden />} {t.dash.moveSave}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
