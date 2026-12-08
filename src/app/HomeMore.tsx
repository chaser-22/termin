import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Dict, Locale } from "@/i18n/dict";
import { CONTACT_LINKS } from "@/lib/contact";
import { FaqItem } from "./FaqItem";
import { HOME_MORE } from "./homeEnd";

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
      </section>

      <section aria-labelledby="faq-title" className="mx-auto mt-20 w-full max-w-3xl">
        <h2 id="faq-title" className={`${heading} scroll-mt-24 reveal`}>
          {m.faqTitle}
        </h2>
        <div className="mt-6 space-y-2">
          {m.faq.map((f, i) => (
            <FaqItem key={i} question={f.q} className="reveal">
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
          ))}
        </div>
      </section>

      <section className="card reveal relative mx-auto mt-20 w-full max-w-5xl overflow-hidden px-6 py-12 text-center sm:py-16">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-48 left-1/2 size-[560px] max-w-full -translate-x-1/2 rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--accent), transparent 65%)" }}
        />
        <h2 className="display relative text-[26px] sm:text-[38px] font-semibold leading-tight tracking-[-0.025em] text-balance">{h.tryFree}</h2>
        <p className="relative mt-2 text-[15px] sm:text-[17px] text-muted">{h.noCommit}</p>
        <Link href="/start" className="btn-primary relative mt-7 h-12 px-7 text-[16px]">
          {t.trial.startTitle} <ArrowRight className="size-4" />
        </Link>
        <p className="relative mt-5 text-[14px]">
          <a href={CONTACT_LINKS.instagram} target="_blank" rel="noreferrer" className="link-draw text-muted hover:text-ink">
            {m.setUpForYou}
          </a>
        </p>
      </section>
    </>
  );
}
