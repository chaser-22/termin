"use client";

import { useActionState } from "react";
import { ArrowRight, Mail, MailCheck } from "lucide-react";
import { requestLoginLink, type LoginState } from "@/app/actions";
import { CodeForm } from "@/components/CodeForm";
import type { Dict } from "@/i18n/dict";

export function LoginForm({ t }: { t: Pick<Dict, "auth" | "common"> }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(requestLoginLink, { status: "idle" });

  if (state.status === "sent") {
    return (
      <div className="pt-1 text-center animate-rise">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-accent text-accent-ink animate-pop shadow-[0_12px_28px_-10px_var(--accent)]">
          <MailCheck className="size-7" />
        </span>
        <p className="mt-4 text-[18px] font-semibold">{t.auth.checkEmail}</p>
        <p className="mt-1 text-[14.5px] text-muted">
          {t.auth.checkEmailBody} <span className="font-semibold text-ink">{state.email}</span>
        </p>
        <CodeForm email={state.email} t={t.auth} />
        {state.devLink && (
          <div className="mt-5 space-y-2 rounded-xl bg-warn-soft p-3.5 text-left text-sm text-warn animate-pop-in [animation-delay:200ms]">
            <p>{t.auth.devLink}</p>
            <a href={state.devLink} className="btn-primary btn-sm w-full">
              {t.auth.devSignIn} {state.email}
            </a>
          </div>
        )}
        {/* a reload clears the form state */}
        <button type="button" onClick={() => location.reload()} className="mt-5 inline-block text-[13.5px] text-muted underline-offset-4 hover:text-ink hover:underline cursor-pointer">
          {t.auth.tryAgain}
        </button>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="email" className="label font-mono text-[11.5px] uppercase tracking-[0.14em]">{t.auth.email}</label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-4 top-1/2 z-10 size-[18px] -translate-y-1/2 text-muted" />
          <input id="email" name="email" type="email" required autoFocus autoComplete="email" inputMode="email" className="input h-13 pl-11 text-base" placeholder="ime@salon.me" />
        </div>
      </div>
      {state.status === "error" && <p className="text-sm text-danger animate-pop-in">{t.common.error}</p>}
      {state.status === "limited" && <p role="alert" className="text-sm text-danger animate-pop-in">{t.auth.tooMany}</p>}
      <button className="btn-primary h-13 w-full justify-between rounded-2xl! text-base" disabled={pending}>
        <span className="flex items-center gap-2">
          {pending && <span className="spinner" aria-hidden />}
          {pending ? t.common.loading : t.auth.sendLink}
        </span>
        <span className="flex items-center gap-3">
          <span aria-hidden className="ticket-barcode" />
          <ArrowRight className="size-4" />
        </span>
      </button>
    </form>
  );
}
