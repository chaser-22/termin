import { Suspense } from "react";
import { MakePageLink } from "../HomeMore";
import { MakePageChooser } from "../MakePageChooser";
import { ArrowRight } from "lucide-react";
import { PageTransition } from "@/components/PageTransition";
import { AuthShell } from "@/components/AuthShell";
import { getDict } from "@/i18n/server";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Prijava" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <PageTransition>
      <Suspense fallback={<div className="flex-1" />}>
        <Login searchParams={searchParams} />
      </Suspense>
    </PageTransition>
  );
}

async function Login({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { error } = await searchParams;
  const { locale, t } = await getDict();
  return (
    <AuthShell locale={locale} t={t} title={t.auth.signIn} bare>
      <MakePageChooser locale={locale} t={t} />
      <div className="animate-rise">
        {/* an envelope: flap and seal on top, the address line is the form */}
        <div className="envelope relative overflow-hidden rounded-[28px] bg-surface px-6 pb-7 pt-[132px] text-center sm:px-8">
          <svg aria-hidden viewBox="0 0 400 100" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-[96px] w-full">
            <path d="M0 0 L200 96 L400 0 Z" fill="var(--surface-2)" />
            <path d="M0 0 L200 96 L400 0" fill="none" stroke="var(--line)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          </svg>
          <span aria-hidden className="envelope-seal absolute left-1/2 top-[56px] grid size-14 -translate-x-1/2 place-items-center rounded-full bg-accent text-[22px] font-extrabold text-accent-ink">
            {t.appName.charAt(0)}
          </span>
          <h1 className="display text-[34px] sm:text-[38px] text-balance">{t.auth.loginTitle}</h1>
          <p className="mx-auto mt-3 max-w-[300px] text-[15px] leading-relaxed text-muted">{t.auth.loginBody}</p>
          {error && <p className="mt-5 rounded-xl bg-danger-soft px-3.5 py-2.5 text-sm text-danger animate-pop-in">{t.auth.invalidLink}</p>}
          <div className="mt-6 text-left">
            <LoginForm t={{ auth: t.auth, common: t.common }} />
          </div>
        </div>
        <p className="mt-7 text-center text-[14.5px] text-muted">
          {t.auth.noAccount}{" "}
          <MakePageLink locale={locale} className="inline-flex items-center gap-1 font-semibold text-accent hover:underline underline-offset-4">
            <ArrowRight className="size-3.5" />
          </MakePageLink>
        </p>
      </div>
    </AuthShell>
  );
}
