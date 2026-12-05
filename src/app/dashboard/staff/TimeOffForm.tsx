"use client";

import { useActionState, useState } from "react";
import { Plus } from "lucide-react";
import type { Dict } from "@/i18n/dict";
import { submitKeepingValues } from "@/lib/form";
import { addTimeOff, type FormState } from "../actions";

/** Add time off: who, which days, all day or between two times, and why. */
export function TimeOffForm({ staff, today, t }: { staff: { id: string; name: string }[]; today: string; t: Pick<Dict, "dash" | "common"> }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addTimeOff, null);
  const [allDay, setAllDay] = useState(true);
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);

  return (
    <form action={action} onSubmit={submitKeepingValues(action)} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr]">
        <label className="block">
          <span className="label">{t.dash.whoIsOff}</span>
          <select name="staffId" className="input">
            {staff.length > 1 && <option value="">{t.dash.wholeBusiness}</option>}
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label">{t.dash.fromDate}</span>
          <input
            name="from"
            type="date"
            required
            min={today}
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              // Keep the range the right way round
              if (e.target.value > to) setTo(e.target.value);
            }}
            className="input tabular-nums"
          />
        </label>
        <label className="block">
          <span className="label">{t.dash.toDate}</span>
          <input name="to" type="date" required min={from} value={to} onChange={(e) => setTo(e.target.value)} className="input tabular-nums" />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
          <input type="checkbox" name="allDay" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} className="size-4 accent-[var(--accent)]" />
          {t.dash.allDay}
        </label>
        {!allDay && (
          <span className="flex items-center gap-2 text-sm animate-pop-in">
            <input name="fromTime" type="time" step={300} required defaultValue="09:00" className="input h-9 w-28 tabular-nums" aria-label={t.dash.from} />
            <span className="text-muted">–</span>
            <input name="toTime" type="time" step={300} required defaultValue="13:00" className="input h-9 w-28 tabular-nums" aria-label={t.dash.to} />
          </span>
        )}
      </div>
      <label className="block">
        <span className="label">{t.dash.offNote}</span>
        <input name="note" maxLength={120} placeholder={t.dash.offNotePlaceholder} className="input" />
      </label>
      {state?.error && <p key={state.error} className="text-sm text-danger animate-pop-in">{t.dash.invalidTimeOff}</p>}
      {state?.ok && !pending && (state.count ?? 0) > 0 && (
        <p className="rounded-lg bg-warn-soft text-warn text-sm px-3 py-2 animate-pop-in">{t.dash.timeOffClashes.replace("{n}", String(state.count))}</p>
      )}
      <div className="flex items-center gap-3">
        <button className="btn-primary btn-sm" disabled={pending}>
          {pending ? <span className="spinner" aria-hidden /> : <Plus className="size-4" />} {t.dash.addTimeOff}
        </button>
        {state?.ok && !pending && <span className="text-sm text-ok animate-pop-in">{t.common.saved}</span>}
      </div>
    </form>
  );
}
