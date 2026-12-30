import { Suspense } from "react";
import { PageTransition } from "@/components/PageTransition";
import QRCode from "qrcode";
import { getDict } from "@/i18n/server";
import type { requireBusiness } from "@/lib/server/auth";
import { requireEditableBusiness } from "@/lib/server/admin";
import { appOrigin } from "@/lib/server/url";
import { CopyLink } from "../CopyLink";
import { and, desc, eq, isNull } from "drizzle-orm";
import { invoices } from "@/db/schema";
import type { Dict, Locale } from "@/i18n/dict";
import { db } from "@/lib/server/db";
import { PLANS, formatDay, formatEur } from "@/lib/plans";
import { SettingsForm } from "./SettingsForm";
import { ContactBlock } from "@/components/ContactBlock";

export default function SettingsPage() {
  return (
    <PageTransition>
      <Suspense fallback={<div className="h-96 rounded-2xl bg-surface-2 animate-pulse" />}>
        <Settings />
      </Suspense>
    </PageTransition>
  );
}

async function Settings() {
  const { business, full } = await requireEditableBusiness();
  const { locale, t } = await getDict();
  const origin = await appOrigin();
  const link = `${origin}/${business.slug}`;
  const qrSvg = await QRCode.toString(link, { type: "svg", margin: 1, color: { dark: "#1b1a17", light: "#ffffff" } });
  const qrHref = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg)}`;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_300px] items-start max-w-5xl stagger">
      {/* min-w-0: lets long fields shrink on narrow phones instead of widening the page */}
      <div className="min-w-0">
        <h1 className="display text-[40px] mb-5">{t.dash.settings}</h1>
        {full && <SettingsForm
          host={origin.replace(/^https?:\/\//, "")}
          business={{
            name: business.name,
            slug: business.slug,
            type: business.type,
            phone: business.phone ?? "",
            address: business.address ?? "",
            city: business.city ?? "",
            description: business.description ?? "",
            minNoticeMinutes: business.minNoticeMinutes,
            maxDaysAhead: business.maxDaysAhead,
            slotStepMinutes: business.slotStepMinutes,
            brandColor: business.brandColor,
          }}
          locale={locale}
          t={{ dash: t.dash, common: t.common, businessTypes: t.businessTypes }}
        />}
        <Billing business={business} t={t} locale={locale} />
        {!full && <div className="mt-8"><ContactBlock t={t} /></div>}
      </div>
      <aside className="card p-5 space-y-4 order-first lg:order-none lg:mt-[68px] min-w-0">
        <p className="text-sm font-medium">{t.dash.bookingLink}</p>
        <CopyLink url={link} copyLabel={t.dash.copy} copiedLabel={t.dash.copied} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qrHref} alt="QR" className="w-full rounded-xl border border-line" />
        <a href={qrHref} download={`${business.slug}-qr.svg`} className="btn-secondary w-full">
          {t.dash.downloadQr}
        </a>
      </aside>
    </div>
  );
}

/** What they're on, how long it's paid, and their pro-formas and invoices to open or print. */
async function Billing({ business, t, locale }: { business: Awaited<ReturnType<typeof requireBusiness>>["business"]; t: Dict; locale: Locale }) {
  const b = t.billing;
  const docs = await (await db())
    .select()
    .from(invoices)
    .where(and(eq(invoices.businessId, business.id), isNull(invoices.voidedAt)))
    .orderBy(desc(invoices.createdAt));
  const now = new Date();
  const status = business.paidUntil
    ? business.paidUntil > now
      ? b.paidUntil.replace("{date}", formatDay(business.paidUntil))
      : b.expired.replace("{date}", formatDay(business.paidUntil))
    : business.trialEndsAt && business.trialEndsAt > now
      ? b.trialUntil.replace("{date}", formatDay(business.trialEndsAt))
      : b.noPlan;
  return (
    <section className="card p-5 mt-5 space-y-3">
      <h2 className="font-semibold">{b.planTitle}</h2>
      <p className="text-sm">
        {business.plan && <span className="font-semibold">Termin {PLANS[business.plan].name[locale]} · </span>}
        <span className={business.paidUntil && business.paidUntil <= now ? "text-danger" : "text-muted"}>{status}</span>
      </p>
      {docs.length > 0 && (
        <div>
          <p className="label">{b.documents}</p>
          <ul className="divide-y divide-line/50 rounded-xl border border-line/60">
            {docs.map((doc) => (
              <li key={doc.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-sm">
                <span className="font-semibold tabular-nums">{doc.number}</span>
                <span className="text-muted">{doc.kind === "proforma" ? b.proforma : b.invoice}</span>
                <span className="tabular-nums">{formatEur(doc.totalCents)}</span>
                {doc.kind === "proforma" && !doc.paidAt && <span className="chip bg-warn-soft text-warn">{b.unpaid}</span>}
                {doc.paidAt && <span className="chip bg-ok-soft text-ok">{b.paid}</span>}
                <a href={`/invoice/${doc.publicToken}`} target="_blank" rel="noreferrer" className="link-draw ml-auto font-medium text-accent">
                  {b.open}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
