import { Suspense } from "react";
import { PageTransition } from "@/components/PageTransition";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { businesses } from "@/db/schema";
import { db } from "@/lib/server/db";
import { getDict } from "@/i18n/server";
import { requireUser } from "@/lib/server/auth";
import { isAdminEmail } from "@/lib/server/admin";
import { logout } from "@/app/actions";
import { HOME_MORE } from "@/app/homeEnd";
import { MakePageLink } from "@/app/HomeMore";
import { MakePageChooser } from "@/app/MakePageChooser";
import { SetupForm } from "./SetupForm";

export default function SetupPage() {
  return (
    <PageTransition>
      <Suspense fallback={<div className="mx-auto max-w-lg h-96 rounded-2xl bg-surface-2 animate-pulse" />}>
        <Setup />
      </Suspense>
    </PageTransition>
  );
}

async function Setup() {
  const user = await requireUser();
  const d = await db();
  if (await d.query.businesses.findFirst({ where: eq(businesses.ownerId, user.id) })) redirect("/dashboard");
  const { locale, t } = await getDict();
  // Signed in with an email that has no page: we build it, they don't
  if (!isAdminEmail(user.email)) {
    return (
      <div className="mx-auto max-w-lg text-center">
        <MakePageChooser locale={locale} t={t} />
        <h1 className="display text-[36px] text-balance">{HOME_MORE[locale].endTitle}</h1>
        <p className="mt-2 text-muted">{HOME_MORE[locale].endBody}</p>
        <p className="mt-4 text-sm text-muted">{user.email}</p>
        <MakePageLink locale={locale} className="btn-primary mt-6 h-12 px-7" />
        <form action={logout} className="mt-3">
          <button className="btn-ghost btn-sm">{t.auth.logout}</button>
        </form>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-lg">
      <h1 className="display text-[44px]">{t.dash.setupTitle}</h1>
      <p className="mt-2 text-muted">{t.dash.setupBody}</p>
      <SetupForm t={{ dash: t.dash, businessTypes: t.businessTypes, common: t.common }} />
    </div>
  );
}
