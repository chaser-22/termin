import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { PageTransition } from "@/components/PageTransition";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { PhoneMock } from "@/components/PhoneMock";
import { ContactBlock } from "@/components/ContactBlock";
import { businesses } from "@/db/schema";
import { getDict } from "@/i18n/server";
import { PageBrand } from "@/components/PageBrand";
import { db } from "@/lib/server/db";
import { termsFor } from "@/lib/terms";
import { VERTICALS, verticalBySlug } from "@/lib/verticals";
import { INDUSTRY_PAGES } from "@/lib/industryPages";
import { Story } from "./Story";

export function generateStaticParams() {
  return VERTICALS.map((v) => ({ vertical: v.slug }));
}

// One page per industry, for links sent in Instagram DMs. Everything on it is
// about that industry: its words, its services, its example booking page.
// The layout is Story.tsx; each industry's own words are in src/lib/industryPages.ts.
export default function VerticalPage({ params }: PageProps<"/za/[vertical]">) {
  return (
    <PageTransition>
      <Suspense fallback={<div className="flex-1" />}>
        <Landing params={params} />
      </Suspense>
    </PageTransition>
  );
}

async function Landing({ params }: { params: Promise<{ vertical: string }> }) {
  const v = verticalBySlug((await params).vertical);
  if (!v) notFound();
  const { locale, t } = await getDict();
  const h = t.home;
  const terms = termsFor(v.setupType);
  // The live example runs on the demo business, when this environment has it
  const demo = await (await db()).query.businesses.findFirst({ where: eq(businesses.slug, v.demo.slice(1)), columns: { id: true } });
  const steps = [
    { title: terms.setUp[locale], body: h.stepSetupSub },
    { title: h.stepShare.replace("{with}", terms.withAudience[locale]), body: h.stepShareSub },
    { title: h.stepBook, body: h.stepBookSub },
  ];
  // A real booking page in example mode, or a drawn one when this environment has no demo business
  const tryPhone = (
    <div className="relative w-[320px] max-w-full rounded-[46px] bg-gradient-to-b from-[#2b2e2e] to-[#0c0d0d] p-2.5 shadow-lift ring-1 ring-white/10">
      <div className="absolute left-1/2 top-4 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-[#0c0d0d]" />
      {demo ? (
        <iframe src={`${v.demo}?preview=1`} title={v.mock.name} loading="lazy" className="block h-[600px] w-full rounded-[37px] bg-bg pt-6" />
      ) : (
        // No demo business in this environment: a drawn picture instead
        <div className="h-[600px] overflow-hidden rounded-[37px]">
          <div className="origin-top-left scale-[0.94]">
            <PhoneMock
              mock={v.mock}
              locale={locale}
              labels={{
                nextFree: t.book.nextFree,
                openUntil: `${t.book.openNow} · ${t.book.until} 20:00`,
                chooseResource: t.book.chooseResource,
                anyResource: t.book.anyResource,
                groupClass: t.book.groupClass,
                placesLeft: t.book.placesLeft,
                lastPlace: t.book.lastPlace,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex-1 flex flex-col overflow-x-clip">
      <PageBrand brand={v.accent} />
      <header className="mx-auto w-full max-w-5xl px-5 py-4 flex items-center justify-between gap-2 animate-rise" style={{ viewTransitionName: "app-header" }}>
        <Link href="/" className="btn-ghost btn-sm -ml-2 min-w-0">
          <ArrowLeft className="size-4 shrink-0" /> <span className="truncate">{h.allTypes}</span>
        </Link>
        <LanguageSwitch current={locale} />
      </header>

      <Story v={v} page={INDUSTRY_PAGES[v.slug]} locale={locale} t={t} steps={steps} tryPhone={tryPhone} />

      <ContactBlock t={t} />
    </div>
  );
}
