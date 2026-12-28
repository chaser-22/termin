import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Bell, Check, Phone, ShieldCheck, Smartphone, Wallet, Wrench } from "lucide-react";
import type { Dict, Locale } from "@/i18n/dict";
import { CONTACT_LINKS } from "@/lib/contact";
import { PLANS } from "@/lib/plans";
import { MAKE_PAGE_HREF } from "./ContactChooser";
import { FaqItem } from "./FaqItem";
import { HOME_MORE } from "./homeEnd";

// One icon per question, in the order of the list in homeEnd.ts: app, price, phone bookings, no-shows, setup, data
const FAQ_ICONS = [Smartphone, Wallet, Phone, Bell, Wrench, ShieldCheck];

const heading = "display text-center text-[24px] sm:text-[30px] font-semibold tracking-[-0.02em]";

const yearly = (plan: "solo" | "studio") => `${PLANS[plan].prices.year! / 100} €`;
const withPrices = (text: string) => text.replace("{studio}", yearly("studio")).replace("{solo}", yearly("solo"));

/** The one main action: it opens the chooser (MakePageChooser must be on the page). */
export function MakePageLink({ locale, className, children }: { locale: Locale; className: string; children?: ReactNode }) {
  const m = HOME_MORE[locale];
  return (
    <a href={MAKE_PAGE_HREF} className={className}>
      {m.cta}
      {children}
    </a>
  );
}

// Right after the demo: we do the work, in three steps.
export function HomeSteps({ locale, t }: { locale: Locale; t: Dict }) {
  return (
    <section aria-labelledby="steps-title" className="stage-wide mt-20">
      <h2 id="steps-title" className={`${heading} xl:text-[40px] scroll-mt-24 reveal`}>
        {t.home.stepsTitle}
      </h2>
      <ol className="mt-6 grid gap-2.5 sm:grid-cols-3 sm:gap-3 xl:mt-8 xl:gap-5">
        {HOME_MORE[locale].steps.map((s, i) => (
          <li key={s.title} className="card p-5 sm:p-6 xl:p-9 reveal" style={{ animationRangeStart: `entry ${i * 12}%` }}>
            <span className="grid size-9 xl:size-12 xl:text-[20px] place-items-center rounded-full bg-accent font-bold text-accent-ink">{i + 1}</span>
            <h3 className="mt-4 xl:mt-6 text-[16px] xl:text-[22px] font-semibold leading-snug tracking-[-0.01em]">{s.title}</h3>
            <p className="mt-1 xl:mt-2 text-[13.5px] xl:text-[17px] leading-relaxed text-muted">{s.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

// After the feature tiles: the price, the questions owners ask, and one last way
// in. These stay in the Termin colour (teal); only the demo wears the industry's.
export function HomeMore({ locale }: { locale: Locale }) {
  const m = HOME_MORE[locale];

  return (
    <>
      <section aria-labelledby="price-title" className="mx-auto mt-20 w-full max-w-md text-center">
        <h2 id="price-title" className={`${heading} xl:text-[40px] scroll-mt-24 reveal`}>
          {m.priceTitle}
        </h2>
        <div className="card reveal mt-6 p-6 sm:p-8">
          <p className="text-[14px] font-semibold text-muted">{m.pricePlan}</p>
          <p className="mt-2">
            <span className="display text-[44px] font-semibold tracking-[-0.03em]">{yearly("studio")}</span>{" "}
            <span className="text-muted">{m.pricePeriod}</span>
          </p>
          <ul className="mt-5 space-y-2 text-left text-[14.5px]">
            {m.priceItems.map((x) => (
              <li key={x} className="flex gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={2.5} /> {x}
              </li>
            ))}
          </ul>
          <MakePageLink locale={locale} className="btn-primary mt-6 h-12 w-full text-[16px]" />
          <p className="mt-3 text-[13.5px] text-muted">{withPrices(m.priceSolo)}</p>
        </div>
      </section>

      <section aria-labelledby="faq-title" className="mx-auto mt-20 w-full max-w-3xl">
        <h2 id="faq-title" className={`${heading} xl:text-[40px] scroll-mt-24 reveal`}>
          {m.faqTitle}
        </h2>
        <div className="mt-6 space-y-2">
          {m.faq.map((f, i) => {
            const Icon = FAQ_ICONS[i % FAQ_ICONS.length];
            return (
            <FaqItem key={i} question={f.q} icon={<Icon className="size-4" />} className="reveal">
              {withPrices(f.a)}
              {f.privacy && (
                <>
                  {" "}
                  <Link href="/privacy" className="text-ink underline underline-offset-4 transition-colors hover:text-accent">
                    {m.privacyMore}
                  </Link>
                </>
              )}
            </FaqItem>
            );
          })}
        </div>
      </section>

      <section className="card reveal relative mx-auto mt-20 w-full max-w-5xl overflow-hidden border-[color-mix(in_srgb,var(--accent)_45%,var(--line))] px-5 py-12 text-center sm:px-10 sm:py-16">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 left-1/2 size-[760px] max-w-none -translate-x-1/2 rounded-full opacity-40 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--accent), transparent 62%)" }}
        />
        <h2 className="display relative text-[28px] sm:text-[44px] font-semibold leading-tight tracking-[-0.03em] text-balance">{m.endTitle}</h2>
        <p className="relative mt-3 text-[15px] sm:text-[18px] text-muted">{m.endBody}</p>
        <div className="relative mt-8 flex flex-col items-center gap-4">
          <MakePageLink locale={locale} className="btn-primary h-12 px-7 text-[16px] shadow-[0_18px_40px_-14px_var(--accent)]">
            <ArrowRight className="size-[18px]" />
          </MakePageLink>
        </div>

        <ul className="relative mt-6 flex flex-wrap justify-center gap-x-5 gap-y-1 text-[13.5px] text-muted">
          {m.trust.map((x) => (
            <li key={x} className="flex items-center gap-1.5">
              <Check className="size-3.5 text-accent" strokeWidth={2.5} /> {x}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
