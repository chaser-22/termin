import { Suspense } from "react";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { invoices } from "@/db/schema";
import { DICTS } from "@/i18n/dict";
import { db } from "@/lib/server/db";
import { SELLER, formatDay, formatEur } from "@/lib/plans";
import { CONTACT } from "@/lib/contact";
import { PrintButton } from "./PrintButton";

export const metadata = { title: "Predračun · Račun", robots: { index: false } };

// A pro-forma (predračun) or invoice (račun) the owner opens from their email or
// Viber, prints, or saves as a PDF. Labels are Montenegrin with English beneath,
// since it's a business document. The secret link is the only way in.
export default function InvoicePage({ params }: PageProps<"/invoice/[token]">) {
  return (
    <main className="flex-1 px-4 py-8 sm:py-12 print:p-0">
      <Suspense fallback={<div className="mx-auto max-w-3xl h-[900px] rounded-3xl bg-surface-2 animate-pulse" />}>
        <Document params={params} />
      </Suspense>
    </main>
  );
}

const me = DICTS.me.billing;
const en = DICTS.en.billing;

/** "Predračun" with "Pro-forma invoice" underneath */
function Label({ k }: { k: keyof typeof me }) {
  return (
    <span className="block text-[11px] font-bold uppercase tracking-[0.12em] text-neutral-500">
      {me[k]} <span className="font-medium normal-case tracking-normal">/ {en[k]}</span>
    </span>
  );
}

async function Document({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (token.length < 10 || token.length > 64) notFound();
  const doc = await (await db()).query.invoices.findFirst({ where: eq(invoices.publicToken, token) });
  if (!doc) notFound();
  const proforma = doc.kind === "proforma";

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex justify-end print:hidden">
        <PrintButton label={`${me.print} / ${en.print}`} />
      </div>
      {/* The paper itself: always light, so it prints and reads like a document */}
      <article className="rounded-3xl bg-white text-neutral-900 shadow-lift p-6 sm:p-10 print:shadow-none print:rounded-none print:p-0 animate-rise">
        {doc.voidedAt && <p className="mb-6 rounded-xl bg-red-50 text-red-700 px-4 py-2.5 text-sm font-semibold">{me.voided} / {en.voided}</p>}
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-200 pb-6">
          <div>
            <p className="display text-[26px]">Termin</p>
            <p className="text-sm text-neutral-500">{CONTACT.email || `Viber ${CONTACT.viber}`}</p>
          </div>
          <div className="text-right">
            <p className="display text-[30px] leading-none">{proforma ? me.proforma : me.invoice}</p>
            <p className="text-sm text-neutral-500">{proforma ? en.proforma : en.invoice}</p>
            <p className="mt-2 font-semibold tabular-nums">{doc.number}</p>
          </div>
        </header>

        <section className="grid gap-6 py-6 sm:grid-cols-2">
          <div>
            <Label k="seller" />
            <p className="mt-1.5 font-semibold">{SELLER.name}</p>
            <p className="text-sm text-neutral-600">{SELLER.address}</p>
            <p className="text-sm text-neutral-600">{SELLER.regNo}</p>
            <p className="text-sm text-neutral-600">{SELLER.taxNo}</p>
          </div>
          <div>
            <Label k="buyer" />
            <p className="mt-1.5 font-semibold">{doc.buyerName}</p>
            {doc.buyerAddress && <p className="text-sm text-neutral-600">{doc.buyerAddress}</p>}
          </div>
        </section>

        <section className="grid gap-4 border-y border-neutral-200 py-4 text-sm sm:grid-cols-3">
          <div>
            <Label k="issued" />
            <p className="mt-1 tabular-nums">{formatDay(doc.issuedAt)}</p>
          </div>
          <div>
            <Label k={proforma ? "due" : "paid"} />
            <p className="mt-1 tabular-nums">{formatDay(proforma ? doc.dueAt : (doc.paidAt ?? doc.issuedAt))}</p>
          </div>
          <div>
            <Label k="period" />
            <p className="mt-1 tabular-nums">
              {formatDay(doc.periodStart)} – {formatDay(doc.periodEnd)}
            </p>
          </div>
        </section>

        <table className="mt-6 w-full text-sm">
          <thead>
            <tr className="border-b border-neutral-200 text-left">
              <th className="pb-2 font-normal">
                <Label k="item" />
              </th>
              <th className="pb-2 text-right font-normal">
                <Label k="amount" />
              </th>
            </tr>
          </thead>
          <tbody>
            {doc.lines.map((line, i) => (
              <tr key={i} className="border-b border-neutral-100">
                <td className="py-3 pr-4">{line.label}</td>
                <td className="py-3 text-right tabular-nums">{formatEur(line.amountCents)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td className="pt-4 text-right">
                <Label k={proforma ? "toPay" : "total"} />
              </td>
              <td className="pt-4 text-right text-xl font-bold tabular-nums">{formatEur(doc.totalCents)}</td>
            </tr>
          </tfoot>
        </table>
        <p className="mt-2 text-right text-xs text-neutral-500">{SELLER.vatNote}</p>

        {proforma && !doc.voidedAt && !doc.paidAt ? (
          <section className="mt-8 rounded-2xl bg-neutral-50 p-5 text-sm print:border print:border-neutral-200">
            <Label k="payment" />
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
              <dt className="text-neutral-500">{me.bank}</dt>
              <dd>{SELLER.bank}</dd>
              <dt className="text-neutral-500">IBAN</dt>
              <dd className="font-semibold tabular-nums">{SELLER.iban}</dd>
              <dt className="text-neutral-500">SWIFT/BIC</dt>
              <dd className="tabular-nums">{SELLER.swift}</dd>
              <dt className="text-neutral-500">{me.reference}</dt>
              <dd className="font-semibold tabular-nums">{doc.number}</dd>
            </dl>
          </section>
        ) : doc.paidAt ? (
          <p className="mt-8 inline-flex rounded-full border-2 border-emerald-600 px-4 py-1.5 text-sm font-bold uppercase tracking-wide text-emerald-700 animate-pop [animation-delay:300ms]">
            {me.paidOn.replace("{date}", formatDay(doc.paidAt))} / {en.paidOn.replace("{date}", formatDay(doc.paidAt))}
          </p>
        ) : null}
      </article>
    </div>
  );
}
