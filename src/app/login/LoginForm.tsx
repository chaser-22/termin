"use client";

import { useActionState } from "react";
import { requestLoginLink, type LoginState } from "@/app/actions";
import { CodeForm } from "@/components/CodeForm";
import type { Dict } from "@/i18n/dict";

/** A sign hung on the door: "Closed" with the email field. Once the link is on its
 *  way it turns over, and the other side takes the code from the email. */
export function LoginForm({ t, hint, invalid }: { t: Pick<Dict, "auth" | "common">; hint: string; invalid: boolean }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(requestLoginLink, { status: "idle" });

  return (
    <div className="sign">
      {/* the nail and the two strings the sign hangs from */}
      <span aria-hidden className="relative z-10 mx-auto block size-3.5 rounded-full bg-ink" />
      <svg aria-hidden viewBox="0 0 200 40" preserveAspectRatio="none" className="-mt-2 -mb-px block h-12 w-full">
        <path d="M100 1 L24 40 M100 1 L176 40" fill="none" stroke="var(--ink)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
      {state.status === "sent" ? (
        <div key="open" className="sign-board sign-open bg-accent text-accent-ink">
          <h1 className="display text-[40px] sm:text-[48px] leading-none">{t.auth.signOpening}</h1>
          <p className="mt-4 text-[18px] font-semibold">{t.auth.checkEmail}</p>
          <p className="mt-1 text-[14.5px] opacity-90">
            {t.auth.checkEmailBody} <span className="font-semibold [overflow-wrap:anywhere]">{state.email}</span>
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
          <button type="button" onClick={() => location.reload()} className="mt-5 inline-block text-[13.5px] opacity-90 underline-offset-4 hover:underline cursor-pointer">
            {t.auth.tryAgain}
          </button>
        </div>
      ) : (
        <div className="sign-board bg-surface">
          <p className="eyebrow text-accent">{t.auth.loginTitle}</p>
          <h1 className="display mt-2 text-[42px] sm:text-[52px] leading-none">{t.auth.signClosed}</h1>
          <p className="mx-auto mt-3 max-w-[280px] text-[15.5px] leading-relaxed text-muted text-balance">{t.auth.signClosedBody}</p>
          {invalid && <p className="mt-4 rounded-xl bg-danger-soft px-3.5 py-2.5 text-sm text-danger animate-pop-in">{t.auth.invalidLink}</p>}
          <form action={action} className="mt-5 space-y-3">
            <label htmlFor="email" className="sr-only">{t.auth.email}</label>
            <input id="email" name="email" type="email" required autoFocus autoComplete="email" inputMode="email" className="input h-13 text-center text-base" placeholder="ime@salon.me" />
            <button className="cta-coral btn-primary h-13 w-full text-base" disabled={pending}>
              {pending && <span className="spinner" aria-hidden />} {t.auth.signOpen}
            </button>
            {state.status === "error" && <p className="text-sm text-danger animate-pop-in">{t.common.error}</p>}
            {state.status === "limited" && <p role="alert" className="text-sm text-danger animate-pop-in">{t.auth.tooMany}</p>}
            <p className="text-[13px] text-muted">{hint}</p>
          </form>
        </div>
      )}
    </div>
  );
}
