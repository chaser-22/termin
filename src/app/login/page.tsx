import { Suspense } from "react";
import Link from "next/link";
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
      <div className="animate-rise">
        {/* a ticket: welcome above the tear line, the form on the stub */}
        <div className="ticket">
          <div className="rounded-t-[28px] rounded-b-[10px] bg-surface px-6 pt-7 pb-6 sm:px-8">
            <p aria-hidden className="flex justify-between font-mono text-[11.5px] uppercase tracking-[0.14em] text-muted">
              <span className="text-accent">{t.appName}</span>
              <span>{t.auth.signIn} · Nº 01</span>
            </p>
            <h1 className="display mt-5 text-[38px] sm:text-[42px] text-balance">{t.auth.loginTitle}</h1>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">{t.auth.loginBody}</p>
            {error && <p className="mt-5 rounded-xl bg-danger-soft px-3.5 py-2.5 text-sm text-danger animate-pop-in">{t.auth.invalidLink}</p>}
          </div>
          <div aria-hidden className="ticket-tear" />
          <div className="rounded-t-[10px] rounded-b-[28px] bg-surface px-6 pt-5 pb-7 sm:px-8">
            <LoginForm t={{ auth: t.auth, common: t.common }} />
          </div>
        </div>
        <p className="mt-7 text-center text-[14.5px] text-muted">
          {t.auth.noAccount}{" "}
          <Link href="/start" className="inline-flex items-center gap-1 font-semibold text-accent hover:underline underline-offset-4">
            {t.trial.startTitle} <ArrowRight className="size-3.5" />
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
