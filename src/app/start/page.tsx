import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { ArrowLeft, Check } from "lucide-react";
import { PageTransition } from "@/components/PageTransition";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { invites } from "@/db/schema";
import { getDict } from "@/i18n/server";
import { db } from "@/lib/server/db";
import { BUSINESS_TYPES, type BusinessType } from "@/lib/slug";
import { VERTICALS } from "@/lib/verticals";
import { PageBrand } from "@/components/PageBrand";
import { StartForm } from "./StartForm";

export const metadata = { title: "Start", robots: { index: false } };

export default function StartPage({ searchParams }: PageProps<"/start">) {
  return (
    <PageTransition>
      <Suspense fallback={<div className="flex-1" />}>
        <Start searchParams={searchParams} />
      </Suspense>
    </PageTransition>
  );
}

async function Start({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { invite: code, type } = await searchParams;
  const { locale, t } = await getDict();
  const invite = typeof code === "string" ? await (await db()).query.invites.findFirst({ where: eq(invites.code, code) }) : undefined;
  const usable = invite && !invite.usedAt ? invite : undefined;
  // Businesses don't sign themselves up: we build the page and send an invite
  if (!usable) redirect("/");
  const defaultType = typeof type === "string" && (BUSINESS_TYPES as readonly string[]).includes(type) ? (type as BusinessType) : undefined;
  const vertical = VERTICALS.find((v) => v.setupType === defaultType);
  const back = vertical?.slug;

  return (
    <div className="flex-1 flex flex-col">
      {vertical && <PageBrand brand={vertical.accent} />}
      <header className="mx-auto w-full max-w-6xl px-5 py-5 flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 sm:gap-4">
          <Link href={usable ? `/p/${usable.code}` : back ? `/za/${back}` : "/"} className="btn-ghost btn-sm -ml-2">
            <ArrowLeft className="size-4" /> <span className="hidden min-[400px]:inline">{t.common.back}</span>
          </Link>
          <Link href="/" className="display text-[22px] tracking-[-0.04em]">{t.appName}</Link>
        </span>
        <LanguageSwitch current={locale} />
      </header>
      {/* Desktop: what happens next on the left, the form on the right. Phones: the form first. */}
      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-5 pt-2 pb-16 lg:grid-cols-[minmax(0,1fr)_500px] lg:gap-20 lg:pt-8">
        <aside className="order-2 lg:order-1">
          <h2 className="display hidden text-[44px] font-semibold leading-[1.05] tracking-[-0.035em] lg:block text-balance">{t.home.heroTitle}</h2>
          {!usable && (
            <ul className="hidden lg:flex mt-5 flex-wrap gap-x-5 gap-y-1.5 text-[15px] text-muted">
              {t.home.trust.map((x) => (
                <li key={x} className="flex items-center gap-1.5">
                  <Check className="size-4 text-accent" strokeWidth={2.5} /> {x}
                </li>
              ))}
            </ul>
          )}
          <p className="text-[12.5px] font-semibold uppercase tracking-[0.14em] text-muted lg:mt-12">{t.trial.nextTitle}</p>
          <ol className="mt-4 space-y-4">
            {t.trial.nextSteps.map((s, i) => (
              <li key={s} className="flex items-start gap-3.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-[14px] font-bold text-accent ring-1 ring-[color-mix(in_srgb,var(--accent)_30%,transparent)]">{i + 1}</span>
                <span className="pt-1 text-[15px] leading-snug lg:text-[16.5px]">{s}</span>
              </li>
            ))}
          </ol>
          <p className="mt-5 text-[14px] leading-relaxed text-muted lg:text-[15px]">{t.trial.nextShare}</p>
        </aside>
        <div className="order-1 lg:order-2">
          <StartForm
            invite={usable ? { code: usable.code, name: usable.businessName, prebuilt: !!usable.businessId } : undefined}
            defaultType={defaultType}
            namePlaceholder={vertical?.mock.name ?? "Berbernica Marko"}
            types={[...VERTICALS.map((v) => ({ type: v.setupType, icon: v.icon, label: v.tile.title[locale] })), { type: "other" as const, icon: "more" as const, label: t.home.other }]}
            t={{ trial: t.trial, common: t.common, auth: t.auth, book: t.book }}
          />
        </div>
      </main>
    </div>
  );
}
