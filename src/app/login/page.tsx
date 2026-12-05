import { Suspense } from "react";
import { PageTransition } from "@/components/PageTransition";
import Link from "next/link";
import { getDict } from "@/i18n/server";
import { HtmlLang } from "@/components/HtmlLang";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Prijava" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <PageTransition>
      <main className="flex-1 grid place-items-center px-4 py-12">
        <Suspense fallback={<div className="w-full max-w-sm h-80 rounded-2xl bg-surface-2 animate-pulse" />}>
          <Login searchParams={searchParams} />
        </Suspense>
      </main>
    </PageTransition>
  );
}

async function Login({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { error } = await searchParams;
  const { locale, t } = await getDict();
  return (
    <div className="w-full max-w-sm">
      <div className="flex items-center justify-between mb-8 animate-rise">
        <Link href="/" className="display text-[28px]">{t.appName}</Link>
        <HtmlLang locale={locale} title={`${t.auth.signIn} · Termin`} />
        <LanguageSwitch current={locale} />
      </div>
      <div className="card p-7 shadow-lift animate-rise [animation-delay:80ms]">
        <h1 className="display text-[36px]">{t.auth.loginTitle}</h1>
        <p className="mt-1.5 text-sm text-muted">{t.auth.loginBody}</p>
        {error && <p className="mt-4 rounded-xl bg-danger-soft text-danger text-sm px-3.5 py-2.5 animate-pop-in [animation-delay:240ms]">{t.auth.invalidLink}</p>}
        <LoginForm t={{ auth: t.auth, common: t.common }} />
      </div>
    </div>
  );
}
