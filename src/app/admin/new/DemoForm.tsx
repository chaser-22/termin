"use client";

import { useActionState, useMemo, useState } from "react";
import { Check, Copy, ExternalLink, Plus, RotateCcw, Sparkles, X } from "lucide-react";
import { BUSINESS_TYPES, type BusinessType } from "@/lib/slug";
import { parsePriceList, type ParsedService } from "@/lib/priceList";
import { submitKeepingValues } from "@/lib/form";
import { createDraft, type DraftState } from "../actions";

const EXAMPLE = `💈 Muško šišanje ........ 10€
Šišanje i brada - 15 eur (45 min)
Uređivanje brade 5e
Dječije šišanje: 7 €`;

/** Paste a price list, check what was read, create the page, copy the DM. */
export function DemoForm() {
  const [state, action, pending] = useActionState<DraftState, FormData>(createDraft, null);
  const [type, setType] = useState<BusinessType>("barber");
  const [text, setText] = useState("");
  // Edits made in the preview; null = follow the pasted text
  const [edited, setEdited] = useState<ParsedService[] | null>(null);
  const parsed = useMemo(() => parsePriceList(text, type), [text, type]);
  const rows = edited ?? parsed;
  const setRow = (i: number, patch: Partial<ParsedService>) => setEdited(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  if (state?.ok) return <Created state={state} onAnother={() => window.location.reload()} />;

  return (
    <form action={action} onSubmit={submitKeepingValues(action)} className="card p-5 space-y-5">
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="block sm:col-span-2">
          <span className="label">Business name</span>
          <input name="name" required minLength={2} maxLength={80} className="input" placeholder="Berbernica Marko" />
        </label>
        <label className="block">
          <span className="label">Type</span>
          <select
            name="type"
            value={type}
            onChange={(e) => {
              setType(e.target.value as BusinessType);
              setEdited(null);
            }}
            className="input"
          >
            {BUSINESS_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label">City</span>
          <input name="city" maxLength={60} className="input" placeholder="Podgorica" />
        </label>
        <label className="block sm:col-span-2">
          <span className="label">Instagram (optional, for your records)</span>
          <input name="instagram" maxLength={80} className="input" placeholder="@berbernica.marko" />
        </label>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <label className="block">
          <span className="label flex items-center justify-between">
            Price list
            <button type="button" className="text-accent text-xs font-semibold" onClick={() => (setText(EXAMPLE), setEdited(null))}>
              Try an example
            </button>
          </span>
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setEdited(null);
            }}
            rows={12}
            className="input h-auto py-3 font-mono text-[13px] leading-relaxed"
            placeholder={"One service per line, e.g.\nŠišanje i brada ...... 15€ / 45 min"}
          />
        </label>

        <div>
          <span className="label flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-accent" /> {rows.length} service{rows.length === 1 ? "" : "s"} found
            </span>
            {edited && (
              <button type="button" className="text-muted text-xs font-semibold inline-flex items-center gap-1" onClick={() => setEdited(null)}>
                <RotateCcw className="size-3" /> Re-read the list
              </button>
            )}
          </span>
          <div className="rounded-2xl border border-line/70 divide-y divide-line/50 min-h-[290px]">
            {rows.length === 0 && <p className="p-4 text-sm text-muted">Paste a price list to see the services here. Lines without a price or length are skipped.</p>}
            {rows.map((r, i) => (
              <div key={i} className="enter grid grid-cols-[1fr_68px_76px_28px] gap-2 items-center px-3 py-2">
                <input value={r.name} onChange={(e) => setRow(i, { name: e.target.value })} className="input h-9 text-sm" aria-label="Service" />
                <input
                  value={r.minutes}
                  onChange={(e) => setRow(i, { minutes: Number(e.target.value) || 0 })}
                  inputMode="numeric"
                  className="input h-9 text-sm tabular-nums px-2"
                  aria-label="Minutes"
                  title="Minutes"
                />
                <input
                  value={r.priceCents === null ? "" : String(r.priceCents / 100)}
                  onChange={(e) => setRow(i, { priceCents: e.target.value.trim() === "" ? null : Math.round(Number(e.target.value.replace(",", ".")) * 100) || 0 })}
                  inputMode="decimal"
                  placeholder="—"
                  className="input h-9 text-sm tabular-nums px-2"
                  aria-label="Price in euros"
                  title="Price (€)"
                />
                <button type="button" onClick={() => setEdited(rows.filter((_, j) => j !== i))} className="close-x grid size-7 place-items-center rounded-full text-muted hover:text-danger hover:bg-danger-soft" aria-label="Remove">
                  <X className="size-3.5" />
                </button>
              </div>
            ))}
            <button type="button" onClick={() => setEdited([...rows, { name: "", minutes: 30, priceCents: null }])} className="w-full px-3 py-2 text-left text-sm font-semibold text-accent inline-flex items-center gap-1.5">
              <Plus className="size-3.5" /> Add a service
            </button>
          </div>
          <p className="mt-1.5 text-xs text-muted">Minutes · price in €. Empty price shows as &quot;price on request&quot;.</p>
        </div>
      </div>

      <input type="hidden" name="services" value={JSON.stringify(rows.filter((r) => r.name.trim().length >= 2 && r.minutes >= 5))} />
      {state && !state.ok && <p className="text-sm text-danger animate-pop-in">{state.error}</p>}
      <button className="btn-primary" disabled={pending || rows.length === 0}>
        {pending && <span className="spinner" aria-hidden />} Create the demo page
      </button>
    </form>
  );
}

function Created({ state, onAnother }: { state: Extract<DraftState, { ok: true }>; onAnother: () => void }) {
  return (
    <div className="card p-5 space-y-4 animate-rise">
      <p className="flex items-center gap-2.5 font-semibold">
        <span className="grid place-items-center size-8 rounded-full bg-ok text-bg animate-pop">
          <Check className="size-4" strokeWidth={3} />
        </span>
        {state.name}&apos;s demo page is ready
      </p>
      <div>
        <span className="label">Their link</span>
        <div className="flex gap-2">
          <a href={state.inviteUrl} target="_blank" rel="noreferrer" className="input flex items-center truncate text-sm text-accent font-medium">
            {state.inviteUrl}
          </a>
          <CopyButton text={state.inviteUrl} />
          <a href={state.inviteUrl} target="_blank" rel="noreferrer" className="btn-secondary shrink-0" aria-label="Open">
            <ExternalLink className="size-4" />
          </a>
        </div>
      </div>
      <div>
        <span className="label flex items-center justify-between">
          Your first message (Montenegrin) <CopyButton text={state.message} small />
        </span>
        <p className="whitespace-pre-line rounded-2xl border border-line/70 bg-surface/60 p-4 text-sm leading-relaxed">{state.message}</p>
      </div>
      <button type="button" onClick={onAnother} className="btn-secondary">
        <Plus className="size-4" /> Make another
      </button>
    </div>
  );
}

function CopyButton({ text, small }: { text: string; small?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={small ? "btn-ghost btn-sm text-accent" : "btn-secondary shrink-0"}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {}
      }}
    >
      {copied ? <Check key="ok" className="size-4 animate-pop" /> : <Copy key="copy" className="size-4" />} {copied ? "Copied" : "Copy"}
    </button>
  );
}
