import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageTransition } from "@/components/PageTransition";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { ContactBlock } from "@/components/ContactBlock";
import { getDict } from "@/i18n/server";
import { PageBrand } from "@/components/PageBrand";
import { MakePageChooser } from "../../MakePageChooser";
import { VERTICALS, verticalBySlug } from "@/lib/verticals";
import { INDUSTRY_PAGES } from "@/lib/industryPages";
import { Story } from "./Story";

export function generateStaticParams() {
  return VERTICALS.map((v) => ({ vertical: v.slug }));
}

// One page per industry, for links sent in Instagram DMs. Everything on it is
// about that industry: its words, its services, its example calendar.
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

  return (
    <div className="flex-1 flex flex-col overflow-x-clip">
      <PageBrand brand={v.accent} />
      <MakePageChooser locale={locale} t={t} />
      <header className="mx-auto w-full max-w-5xl px-5 py-4 flex items-center justify-between gap-2 animate-rise" style={{ viewTransitionName: "app-header" }}>
        <Link href="/" className="btn-ghost btn-sm -ml-2 min-w-0">
          <ArrowLeft className="size-4 shrink-0" /> <span className="truncate">{h.allTypes}</span>
        </Link>
        <LanguageSwitch current={locale} />
      </header>

      <Story v={v} page={INDUSTRY_PAGES[v.slug]} locale={locale} t={t} />

      <ContactBlock t={t} />
    </div>
  );
}
