"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import type { Dict } from "@/i18n/dict";
import { submitKeepingValues } from "@/lib/form";
import { createDashboardBooking, type FormState } from "./actions";

type Props = {
  date: string;
  services: { id: string; name: string; durationMinutes: number }[];
  staff: { id: string; name: string }[];
  defaultTime: string;
  t: Pick<Dict, "dash" | "book" | "common">;
};

export function NewBookingForm({ date, services, staff, defaultTime, t }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(createDashboardBooking, null);
  const formRef = useRef<HTMLFormElement>(null);
  // Collapsed on phones so the calendar stays in view; always open on large screens
  const [open, setOpen] = useState(false);
  // Walk-ins may not leave a number; phone bookings always have one
  const [source, setSource] = useState<"walk_in" | "phone">("walk_in");

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  const errorText =
    state?.error === "conflict" ? t.dash.conflict
    : state?.error === "timeOff" ? t.dash.timeOffBlocked
    : state?.error === "phone" ? t.book.invalidPhone
    : state?.error ? t.common.error
    : null;

  return (
    <form
      ref={formRef}
      action={action}
      onSubmit={submitKeepingValues(action)}
      className="card p-4 space-y-3"
    >
      <button type="button" onClick={() => setOpen(!open)} className="w-full flex items-center justify-between display text-[24px] lg:pointer-events-none cursor-pointer">
        {t.dash.newBooking}
        <Plus aria-hidden className={`lg:hidden size-5 text-accent transition-transform duration-300 ${open ? "rotate-[135deg]" : ""}`} />
      </button>
      {/* Folds open on phones; always open on large screens */}
      <div className="fold lg:!grid lg:!grid-rows-[1fr] lg:!visible lg:!opacity-100" data-open={open ? "" : undefined}>
      <div className="-m-1 p-1">
      <div className="space-y-3">
      <input type="hidden" name="date" value={date} />
      <div className="grid grid-cols-2 gap-2 text-sm">
        <label className="flex items-center gap-2 rounded-xl border border-line px-3 h-10 transition-colors hover:border-accent/50 has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:checked]:animate-select-pop cursor-pointer">
          <input type="radio" name="source" value="walk_in" checked={source === "walk_in"} onChange={() => setSource("walk_in")} className="accent-[var(--accent)]" /> {t.dash.walkIn}
        </label>
        <label className="flex items-center gap-2 rounded-xl border border-line px-3 h-10 transition-colors hover:border-accent/50 has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:checked]:animate-select-pop cursor-pointer">
          <input type="radio" name="source" value="phone" checked={source === "phone"} onChange={() => setSource("phone")} className="accent-[var(--accent)]" /> {t.dash.phoneBooking}
        </label>
      </div>
      <select name="serviceId" className="input" required>
        {services.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name} ({s.durationMinutes} {t.common.minutes})
          </option>
        ))}
      </select>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <select name="staffId" className="input" required>
          {staff.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <input name="time" type="time" step={300} defaultValue={defaultTime} required className="input w-28 tabular-nums" />
      </div>
      <input name="name" className="input" required placeholder={t.book.name} autoComplete="off" />
      <input name="phone" className="input" required={source === "phone"} type="tel" placeholder={source === "phone" ? t.book.phone : t.dash.phoneOptional} autoComplete="off" />
      <input name="note" className="input" placeholder={t.book.note} />
      {errorText && <p key={state?.error} className="text-sm text-danger animate-pop-in">{errorText}</p>}
      {state?.ok && <p className="text-sm text-ok animate-pop-in">{t.common.saved}</p>}
      <button className="btn-primary w-full" disabled={pending || services.length === 0}>
        {pending && <span className="spinner" aria-hidden />} {pending ? t.common.loading : t.dash.create}
      </button>
      </div>
      </div>
      </div>
    </form>
  );
}
