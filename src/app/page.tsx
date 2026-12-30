import { Fragment, Suspense, type CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, MessageCircle } from "lucide-react";
import { PageTransition } from "@/components/PageTransition";
import { HtmlLang } from "@/components/HtmlLang";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { getDict } from "@/i18n/server";
import { CONTACT, CONTACT_LINKS } from "@/lib/contact";
import { VERTICALS } from "@/lib/verticals";
import { FeatureTiles } from "./FeatureTiles";
import { FEATURES } from "./features";
import { HOME_MORE } from "./homeEnd";
import { MAKE_PAGE_HREF } from "./ContactChooser";
import { MakePageChooser } from "./MakePageChooser";
import { HomeMore, HomeSteps, MakePageLink } from "./HomeMore";
import { PillHeader } from "./PillHeader";
import { IndustryCarousel, type CarouselCard } from "./IndustryCarousel";
import { demoLabels, demoPreview, ownPreview } from "./demoData";
import { brandCss } from "@/lib/brand";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <PageTransition>
      <Suspense fallback={<div className="flex-1" />}>
        <Landing />
      </Suspense>
    </PageTransition>
  );
}

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

// For visitors from the Termin Instagram bio: one sentence, then a demo for their kind of business.
async function Landing() {
  const { locale, t } = await getDict();
  const h = t.home;
  const cards: CarouselCard[] = [
    ...VERTICALS.map((v) => ({
      slug: v.slug,
      href: `/za/${v.slug}`,
      icon: v.icon,
      title: v.tile.title[locale],
      line: v.tile.line[locale],
      preview: demoPreview(v, locale),
    })),
    { slug: "other", href: MAKE_PAGE_HREF, icon: "more" as const, title: h.other, line: h.otherLine, preview: ownPreview(locale) },
  ];
  // "Manje poziva. Više termina." reads as beats, the last one in the accent colour
  const beats = h.heroTitle.split(/(?<=\.)\s+/);

  return (
    <div className="flex-1 flex flex-col overflow-x-clip">
      <HtmlLang locale={locale} title={h.pageTitle} />
      <MakePageChooser locale={locale} t={t} />
      <PillHeader
        brand={<span className="display text-[23px] lg:text-[26px] tracking-[-0.04em]">{t.appName}</span>}
        controls={
          <>
            <LanguageSwitch current={locale} large />
            <Link href="/login" className="btn-secondary btn-sm px-3 min-[360px]:px-3.5 whitespace-nowrap lg:h-10 lg:px-4.5 lg:text-[15px]">
              {t.auth.signIn}
            </Link>
          </>
        }
        cta={<MakePageLink locale={locale} className="cta-coral btn-primary btn-sm hidden sm:inline-flex whitespace-nowrap lg:h-10 lg:px-5 lg:text-[15px]" />}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 flex flex-col pt-3 sm:pt-6 pb-16">
        <div className="text-center">
          <h1 className="display mx-auto max-w-[15ch] sm:max-w-none text-[clamp(1.85rem,7.4vw,3.3rem)] xl:text-[3.75rem] font-semibold leading-[1.04] tracking-[-0.038em]">
            {beats.map((b, i) => (
              <Fragment key={b}>
                {i > 0 && " "}
                <span className={`enter inline-block ${i === beats.length - 1 ? "text-accent" : ""}`} style={delay(i * 70)}>
                  {b}
                </span>
              </Fragment>
            ))}
          </h1>
          <p className="enter mx-auto mt-3 max-w-[30ch] sm:max-w-none text-[18px] sm:text-[21px] leading-snug text-muted text-balance" style={delay(220)}>
            {h.heroBody}
          </p>
          {/* Phones: the header has no room for it, and most visitors arrive on one */}
          <div className="enter mt-4 sm:hidden" style={delay(270)}>
            <MakePageLink locale={locale} className="cta-coral btn-primary h-12 px-7 text-[16px]">
              <ArrowRight className="size-4" />
            </MakePageLink>
          </div>
        </div>

        {/* the industry chips speak for themselves; the heading stays for screen readers */}
        <section id="pick" className="mt-5 sm:mt-7 scroll-mt-24" aria-labelledby="pick-title">
          <h2 id="pick-title" className="sr-only">
            {h.pickTitle}
          </h2>

          <div className="enter -mx-5 sm:mx-0" style={delay(320)}>
            <style>{VERTICALS.map((v) => brandCss(v.accent, `[data-accent="${v.slug}"]`)).join("")}</style>
            <IndustryCarousel
              cards={cards}
              labels={demoLabels(t)}
            />
          </div>

          {/* After the demo, one clear next step and the three answers an owner wants first:
              trial, no card, no commission. (30 days when we build the page.) (The header keeps its own button above.) */}
          <div className="enter mt-2 flex flex-col items-center gap-3" style={delay(380)}>
            <MakePageLink locale={locale} className="cta-coral btn-primary h-12 px-7 text-[16px]">
              <ArrowRight className="size-4" />
            </MakePageLink>
            <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-[13.5px] text-muted">
              {HOME_MORE[locale].trust.map((x) => (
                <li key={x} className="flex items-center gap-1.5">
                  <Check className="size-3.5 text-accent" strokeWidth={2.5} /> {x}
                </li>
              ))}
            </ul>
          </div>

          {/* Phones: every industry one tap away, without swiping (desktop has the chip row above the cards) */}
          <nav aria-label={h.orPick} className="enter mt-6 text-center lg:hidden" style={delay(420)}>
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-muted">{h.orPick}</p>
            <ul className="mt-3 flex flex-wrap justify-center gap-2">
              {[...VERTICALS.map((v) => ({ href: `/za/${v.slug}`, title: v.tile.title[locale] })), { href: MAKE_PAGE_HREF, title: h.other }].map((x) => (
                <li key={x.href}>
                  <Link href={x.href} className="inline-flex h-9 items-center rounded-full border border-line px-3.5 text-[13.5px] font-medium text-ink/85 transition hover:border-accent hover:text-ink hover:bg-glass active:scale-[0.97]">
                    {x.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </section>
        <HomeSteps locale={locale} t={t} />
        <FeatureTiles
          title={FEATURES[locale].title}
          items={FEATURES[locale].items}
          mini={FEATURES[locale].mini}
          bookBoth={[FEATURES.me.mini.book, FEATURES.en.mini.book]}
        />
        <HomeMore locale={locale} />
      </main>

      <footer className="reveal mx-auto w-full max-w-5xl px-5 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line/40 text-sm text-muted">
        <span>
          <span className="display text-[17px] text-ink">{t.appName}</span> · © 2026 ·{" "}
          <Link href="/privacy" className="link-draw hover:text-ink">
            {t.book.privacy}
          </Link>
        </span>
        <span className="flex items-center gap-1">
          <span>{t.home.contactTitle}</span>
          {CONTACT_LINKS.instagram && (
            <a href={CONTACT_LINKS.instagram} target="_blank" rel="noreferrer" className="btn-ghost btn-sm px-2.5 text-ink">
              @{CONTACT.instagram}
            </a>
          )}
          <a href={CONTACT_LINKS.viber} className="btn-ghost btn-sm px-2.5 text-ink">
            Viber
          </a>
          <a href={CONTACT_LINKS.whatsapp} target="_blank" rel="noreferrer" className="btn-ghost btn-sm px-2.5 text-ink">
            <MessageCircle className="size-3.5" /> WhatsApp
          </a>
        </span>
      </footer>
    </div>
  );
}
