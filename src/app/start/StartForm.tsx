"use client";

import { useActionState, useState } from "react";
import { Check, Mail } from "lucide-react";
import { startTrial, type LoginState } from "@/app/actions";
import type { Dict } from "@/i18n/dict";
import { CodeForm } from "@/components/CodeForm";
import { VerticalIcon } from "@/components/VerticalIcon";
import type { Vertical } from "@/lib/verticals";
import type { BusinessType } from "@/lib/slug";

type Props = {
  /** prebuilt: you already made their page, so the setup trial applies */
  invite?: { code: string; name: string; prebuilt?: boolean };
  defaultType?: BusinessType;
  namePlaceholder?: string;
  types: { type: BusinessType; icon: Vertical["icon"] | "more"; label: string }[];
  t: Pick<Dict, "trial" | "common" | "auth" | "book">;
};

/** Activation: one email field with an invite, three fields without. No password. */
export function StartForm({ invite, defaultType, namePlaceholder, types, t }: Props) {
  const [state, action, pending] = useActionState<LoginState, FormData>(startTrial, { status: "idle" });
  const [type, setType] = useState<BusinessType | undefined>(defaultType);
  const [email, setEmail] = useState("");
  const [picking, setPicking] = useState(false);

  if (state.status === "sent") {
    return (
      <div className="start-card text-center animate-rise">
        <span className="mx-auto grid place-items-center size-16 rounded-full bg-accent text-accent-ink animate-pop">
          <Mail className="size-7" />
        </span>
        <h1 className="display text-[34px] mt-6">{t.trial.checkEmail}</h1>
        <p className="mt-2 text-lg text-muted">{t.trial.checkEmailBody}</p>
        <p className="mt-4 text-sm text-muted animate-rise [animation-delay:160ms]">{state.email}</p>
        <CodeForm email={state.email} t={t.auth} />
        {state.devLink && (
          <div className="mt-6 rounded-xl bg-warn-soft text-warn text-sm p-3.5 space-y-2 text-left animate-pop-in [animation-delay:240ms]">
            <p>{t.auth.devLink}</p>
            <a href={state.devLink} className="btn-primary btn-sm w-full">
              {t.auth.devSignIn} {state.email}
            </a>
          </div>
        )}
      </div>
    );
  }

  return (
    <form action={action} className="start-card animate-rise">
      <h1 className="display text-[30px] sm:text-[34px] text-center">{invite ? t.trial.oneStep : t.trial.startTitle}</h1>
      <p className="mt-2 text-center text-sm text-muted">{invite?.prebuilt ? t.trial.reassuranceSetup : t.trial.reassurance}</p>
      <div className="mt-8 space-y-5">
        {invite ? (
          <>
            <input type="hidden" name="invite" value={invite.code} />
            <p className="card px-4 py-3.5 flex items-center justify-between font-semibold animate-pop-in">
              {invite.name} <Check className="size-5 text-ok animate-pop [animation-delay:200ms]" />
            </p>
          </>
        ) : (
          <>
            <div>
              <label className="label" htmlFor="name">{t.trial.businessName}</label>
              <input id="name" name="name" required minLength={2} maxLength={80} className="input h-13 text-base" placeholder={namePlaceholder} />
            </div>
            {defaultType && !picking ? (
              // Already chosen on the industry page: don't ask again
              <p className="flex items-center justify-between gap-3 rounded-xl bg-accent-soft px-4 py-3 text-sm">
                <span className="flex items-center gap-2 font-semibold text-accent">
                  <VerticalIcon icon={types.find((x) => x.type === type)?.icon ?? "more"} className="size-4" />
                  {types.find((x) => x.type === type)?.label}
                </span>
                <input type="hidden" name="type" value={type} />
                <button type="button" onClick={() => setPicking(true)} className="text-muted underline underline-offset-4 transition-colors hover:text-ink">
                  {t.trial.change}
                </button>
              </p>
            ) : (
            <fieldset className={picking ? "animate-pop-in" : ""}>
              <legend className="label">{t.trial.businessType}</legend>
              {/* eight types: 2 x 4 on phones (icon beside the name), 4 x 2 wider (icon above) */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {types.map((x) => (
                  <label key={x.type} className="flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded-2xl border border-line/70 bg-surface/60 px-3 py-2.5 text-[13px] font-semibold leading-tight transition hover:border-ink/30 active:scale-[0.97] sm:min-h-[92px] sm:flex-col sm:justify-center sm:gap-2 sm:px-1.5 sm:text-center has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:checked]:animate-select-pop has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent">
                    <input type="radio" name="type" value={x.type} required checked={type === x.type} onChange={() => setType(x.type)} className="sr-only" />
                    <VerticalIcon icon={x.icon} className="size-5 shrink-0 text-accent sm:size-6" strokeWidth={1.9} />
                    {x.label}
                  </label>
                ))}
              </div>
            </fieldset>
            )}
          </>
        )}
        <div>
          <label className="label" htmlFor="email">{t.trial.email}</label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            className="input h-13 text-base"
            placeholder="ime@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        {state.status === "error" && <p className="text-sm text-danger animate-pop-in">{t.common.error}</p>}
        {state.status === "limited" && <p role="alert" className="text-sm text-danger animate-pop-in">{t.auth.tooMany}</p>}
        <button className="btn-primary w-full h-14 text-base" disabled={pending}>
          {pending && <span className="spinner" aria-hidden />} {pending ? t.common.loading : t.trial.sendLink}
        </button>
        <p className="text-center text-sm text-muted">{t.trial.linkHint}</p>
        <p className="text-center text-xs text-muted">
          <a href="/privacy" target="_blank" className="link-draw hover:text-ink">
            {t.book.privacy}
          </a>
        </p>
      </div>
    </form>
  );
}
