import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, LogIn } from "lucide-react";
import { PageTransition } from "@/components/PageTransition";
import { AuthShell } from "@/components/AuthShell";
import { SubmitButton } from "@/components/SubmitButton";
import { confirmLogin } from "@/app/actions";
import { getDict } from "@/i18n/server";

export const metadata = { title: "Prijava", robots: { index: false } };

// The emailed link lands here; signing in needs a click, so email security
// scanners that open links automatically don't use up the one-time token.
export default function VerifyPage({ searchParams }: PageProps<"/auth/verify">) {
  return (
    <PageTransition>
      <Suspense fallback={<div className="flex-1" />}>
        <Verify searchParams={searchParams} />
      </Suspense>
    </PageTransition>
  );
}

async function Verify({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { token } = await searchParams;
  const { locale, t } = await getDict();
  return (
    <AuthShell locale={locale} t={t} title={t.auth.signIn}>
      {typeof token !== "string" || !token ? (
        <div className="animate-rise">
          <p className="rounded-xl bg-danger-soft px-4 py-3 text-danger">{t.auth.invalidLink}</p>
          <Link href="/login" className="btn-primary mt-5 h-12 w-full">
            {t.auth.signIn} <ArrowRight className="size-4" />
          </Link>
        </div>
      ) : (
        <form action={confirmLogin.bind(null, token)} className="animate-rise">
          <span className="grid size-14 place-items-center rounded-2xl bg-accent text-accent-ink shadow-[0_12px_28px_-10px_var(--accent)] animate-pop">
            <LogIn className="size-7" />
          </span>
          <h1 className="display mt-6 text-[32px] sm:text-[36px] font-semibold leading-tight tracking-[-0.03em]">{t.auth.continueTitle}</h1>
          <p className="mt-2 text-[15.5px] text-muted">{t.auth.continueBody}</p>
          <SubmitButton className="btn-primary mt-8 h-13 w-full text-base">
            {t.auth.continueButton} <ArrowRight className="size-4" />
          </SubmitButton>
        </form>
      )}
    </AuthShell>
  );
}
