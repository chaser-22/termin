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
        <LoginForm t={{ auth: t.auth, common: t.common }} hint={t.trial.linkHint} invalid={!!error} />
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
