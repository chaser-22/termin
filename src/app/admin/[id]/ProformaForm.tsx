"use client";

import { useActionState, useState } from "react";
import { PLAN_KEYS, type BillingPeriod, type PlanKey } from "@/db/schema";
import { submitKeepingValues } from "@/lib/form";
import { PLANS, PERIOD_NAMES, SETUP_FEE_CENTS, formatEur } from "@/lib/plans";
import { createProforma, type ProformaState } from "../actions";

/** Plan, period, optional custom price (e.g. €240 founding offer), setup fee, email it. */
export function ProformaForm({ businessId, defaultPlan }: { businessId: string; defaultPlan: PlanKey }) {
  const [state, action, pending] = useActionState<ProformaState, FormData>(createProforma, null);
  const [plan, setPlan] = useState<PlanKey>(defaultPlan);
  const periods = Object.keys(PLANS[plan].prices) as BillingPeriod[];
  const [period, setPeriod] = useState<BillingPeriod>(periods[0]);
  const current = periods.includes(period) ? period : periods[0];

  return (
    <form action={action} onSubmit={submitKeepingValues(action)} className="space-y-3">
      <input type="hidden" name="businessId" value={businessId} />
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="label">Plan</span>
          <select name="plan" value={plan} onChange={(e) => setPlan(e.target.value as PlanKey)} className="input">
            {PLAN_KEYS.map((k) => (
              <option key={k} value={k}>
                {PLANS[k].name.en}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label">Period</span>
          <select name="period" value={current} onChange={(e) => setPeriod(e.target.value as BillingPeriod)} className="input">
            {periods.map((p) => (
              <option key={p} value={p}>
                {PERIOD_NAMES[p].en} · {formatEur(PLANS[plan].prices[p]!)}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label">Custom price € (optional)</span>
          <input name="price" inputMode="decimal" placeholder={String(PLANS[plan].prices[current]! / 100)} className="input tabular-nums" />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" name="setupFee" className="size-4 accent-[var(--accent)]" /> Add setup fee ({formatEur(SETUP_FEE_CENTS)})
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" name="email" defaultChecked className="size-4 accent-[var(--accent)]" /> Email it to the owner
        </label>
      </div>
      <div className="flex items-center gap-3">
        <button className="btn-primary btn-sm" disabled={pending}>
          {pending && <span className="spinner" aria-hidden />} Create pro-forma
        </button>
        {state?.ok && !pending && (
          <span className="text-sm text-ok animate-pop-in">Created{state.emailed ? " and emailed" : " (not emailed: no email service yet, or unticked)"}.</span>
        )}
        {state?.error && <span className="text-sm text-danger animate-pop-in">{state.error}</span>}
      </div>
    </form>
  );
}
