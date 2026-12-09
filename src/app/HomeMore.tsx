import Link from "next/link";
import { ArrowRight, Bell, Check, Handshake, Phone, Rocket, ShieldCheck, Smartphone, Wallet, Wrench } from "lucide-react";
import type { Dict, Locale } from "@/i18n/dict";
import { CONTACT_LINKS } from "@/lib/contact";
import { FaqItem } from "./FaqItem";
import { HOME_MORE } from "./homeEnd";

// One icon per question, in the order of the list in homeEnd.ts: app, price, phone bookings, no-shows, setup, data
const FAQ_ICONS = [Smartphone, Wallet, Phone, Bell, Wrench, ShieldCheck];

const heading = "display text-center text-[24px] sm:text-[30px] font-semibold tracking-[-0.02em]";

// After the demo and the feature tiles: how to start in three steps, the
// questions owners ask before signing up, and one last way in. These stay in
// the Termin colour (teal); only the demo above wears the industry's colour.
export function HomeMore({ locale, t }: { locale: Locale; t: Dict }) {
  const h = t.home;
  const m = HOME_MORE[locale];
  const steps = [
    { title: m.steps[0], body: h.stepSetupSub },
    { title: m.steps[1], body: h.stepShareSub },
    { title: h.stepBook, body: h.stepBookSub },
  ];

  return (
    <>
      <section aria-labelledby="steps-title" className="stage-wide mt-20">
        <h2 id="steps-title" className={`${heading} xl:text-[40px] scroll-mt-24 reveal`}>
          {h.stepsTitle}
        </h2>
        <ol className="mt-6 grid gap-2.5 sm:grid-cols-3 sm:gap-3 xl:mt-8 xl:gap-5">
          {steps.map((s, i) => (
            <li key={s.title} className="card p-5 sm:p-6 xl:p-9 reveal" style={{ animationRangeStart: `entry ${i * 12}%` }}>
              <span className="grid size-9 xl:size-12 xl:text-[20px] place-items-center rounded-full bg-accent font-bold text-accent-ink">{i + 1}</span>
              <h3 className="mt-4 xl:mt-6 text-[16px] xl:text-[22px] font-semibold leading-snug tracking-[-0.01em]">{s.title}</h3>
              <p className="mt-1 xl:mt-2 text-[13.5px] xl:text-[17px] leading-relaxed text-muted">{s.body}</p>
            </li>
          ))}
        </ol>
        <p className="reveal mt-5 text-center text-[14px] sm:text-[15px] xl:text-[17px] text-muted">
          {m.stepsNote}{" "}
          <a href={CONTACT_LINKS.instagram} target="_blank" rel="noreferrer" className="link-draw font-semibold text-ink hover:text-accent">
            Instagram
          </a>
          {" · "}
          <a href={CONTACT_LINKS.whatsapp} target="_blank" rel="noreferrer" className="link-draw font-semibold text-ink hover:text-accent">
            WhatsApp
          </a>
        </p>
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
              {f.a}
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
        <h2 className="display relative text-[28px] sm:text-[44px] font-semibold leading-tight tracking-[-0.03em] text-balance">{h.tryFree}</h2>
        <p className="relative mt-3 text-[15px] sm:text-[18px] text-muted">{h.noCommit}</p>

        {/* Two ways in: do it yourself, or hand it over. The first is the main one. */}
        <div className="relative mt-9 grid gap-3 text-left sm:grid-cols-2 sm:gap-4">
          <div className="flex flex-col rounded-3xl border border-[color-mix(in_srgb,var(--accent)_55%,var(--line))] bg-[color-mix(in_srgb,var(--surface)_80%,transparent)] p-6 sm:p-7">
            <span className="grid size-10 place-items-center rounded-full bg-accent text-accent-ink"><Rocket className="size-[18px]" /></span>
            <h3 className="mt-4 text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em]">{m.selfTitle}</h3>
            <p className="mt-1.5 flex-1 text-[14px] sm:text-[15px] leading-relaxed text-muted">{m.selfBody}</p>
            <Link href="/start" className="btn-primary mt-6 h-12 whitespace-nowrap px-6 text-[16px] shadow-[0_18px_40px_-14px_var(--accent)]">
              {t.trial.startTitle} <ArrowRight className="size-[18px]" />
            </Link>
          </div>
          <div className="flex flex-col rounded-3xl border border-line bg-[color-mix(in_srgb,var(--surface)_80%,transparent)] p-6 sm:p-7">
            <span className="grid size-10 place-items-center rounded-full bg-accent-soft text-accent"><Handshake className="size-[18px]" /></span>
            <h3 className="mt-4 text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em]">{m.forYouTitle}</h3>
            <p className="mt-1.5 flex-1 text-[14px] sm:text-[15px] leading-relaxed text-muted">{m.forYouBody}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <a href={CONTACT_LINKS.instagram} target="_blank" rel="noreferrer" className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full border border-ink/25 px-5 text-[15px] font-semibold transition hover:border-accent hover:bg-glass">
                Instagram
              </a>
              <a href={CONTACT_LINKS.whatsapp} target="_blank" rel="noreferrer" className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full border border-ink/25 px-5 text-[15px] font-semibold transition hover:border-accent hover:bg-glass">
                WhatsApp
              </a>
            </div>
          </div>
        </div>

        <ul className="relative mt-6 flex flex-wrap justify-center gap-x-5 gap-y-1 text-[13.5px] text-muted">
          {h.trust.map((x) => (
            <li key={x} className="flex items-center gap-1.5">
              <Check className="size-3.5 text-accent" strokeWidth={2.5} /> {x}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
