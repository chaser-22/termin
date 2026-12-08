"use client";

import { useActionState } from "react";
import { confirmLoginCode } from "@/app/actions";
import type { Dict } from "@/i18n/dict";

/** Signs in right here, for when the emailed link would open in another browser. */
export function CodeForm({ email, t }: { email: string; t: Dict["auth"] }) {
  const [state, action, pending] = useActionState(confirmLoginCode, { wrong: false });
  return (
    <form action={action} className="mt-5 text-left">
      <input type="hidden" name="email" value={email} />
      <label htmlFor="code" className="label text-center">{t.code}</label>
      <input id="code" name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="\s*(\d\s*){6}" maxLength={9} className="input h-13 text-center font-mono text-[22px] tracking-[0.4em]" />
      {state.wrong && !pending && <p role="alert" className="mt-2 text-center text-sm text-danger animate-pop-in">{t.codeWrong}</p>}
      <button className="btn-primary mt-3 w-full" disabled={pending}>
        {pending && <span className="spinner" aria-hidden />} {t.codeSubmit}
      </button>
    </form>
  );
}
