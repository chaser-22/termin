// Plans, prices and the seller details printed on invoices. Safe to import from
// client components. Prices from the business case in reports/ (all in EUR cents).
import type { BillingPeriod, PlanKey } from "@/db/schema";
import { localize, type Text } from "@/i18n/translate";

export type Plan = {
  name: Text;
  /** Price per billing period; a plan only offers the periods listed */
  prices: Partial<Record<BillingPeriod, number>>;
};

export const PLANS = localize<Record<PlanKey, Plan>>({
  solo: { name: { me: "Solo", en: "Solo" }, prices: { year: 12_000, quarter: 3_600 } },
  studio: { name: { me: "Studio (2–6 osoba)", en: "Studio (2–6 staff)" }, prices: { year: 29_000, quarter: 8_700 } },
  klinika: { name: { me: "Klinika", en: "Clinic" }, prices: { year: 69_000, quarter: 20_700 } },
  sezona: { name: { me: "Sezona (april–oktobar)", en: "Season (April–October)" }, prices: { season: 39_000 } },
});

export const PERIOD_NAMES = localize<Record<BillingPeriod, Text>>({
  year: { me: "godišnje", en: "yearly" },
  quarter: { me: "kvartalno", en: "quarterly" },
  season: { me: "sezona", en: "season" },
});

/** One-off setup, usually waived on yearly payment */
export const SETUP_FEE_CENTS = 9_900;
/** Days to pay a pro-forma */
export const PAYMENT_DAYS = 8;
/** Trial for pages you set up yourself (self sign-up keeps TRIAL_DAYS) */
export const SETUP_TRIAL_DAYS = 30;

// Fill these in before sending the first invoice, and check VAT with an accountant.
export const SELLER = {
  name: "[Ime i prezime ili naziv firme]",
  address: "[Adresa, grad, država]",
  regNo: "[Matični broj / org.nr]",
  taxNo: "[PIB / VAT broj]",
  bank: "[Naziv banke]",
  iban: "[IBAN]",
  swift: "[SWIFT/BIC]",
  // Shown under the total, e.g. "PDV nije obračunat – prenos poreske obaveze."
  vatNote: "[Napomena o PDV-u – provjeriti sa računovođom]",
};

/**
 * The paid period that starts at `from`: a year, three months, or the season
 * (April–October) that is current or next.
 */
export function periodRange(period: BillingPeriod, from: Date): { start: Date; end: Date } {
  const start = new Date(from);
  if (period === "season") {
    const y = start.getUTCFullYear();
    // After this season's end, sell next year's
    const year = start > new Date(Date.UTC(y, 9, 31, 23, 59, 59)) ? y + 1 : y;
    const seasonStart = new Date(Date.UTC(year, 3, 1));
    return { start: start > seasonStart ? start : seasonStart, end: new Date(Date.UTC(year, 9, 31, 23, 59, 59)) };
  }
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + (period === "year" ? 12 : 3));
  return { start, end };
}

/** "290,00 €" */
export function formatEur(cents: number): string {
  return `${(cents / 100).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
}

/** "06.12.2026" */
export function formatDay(d: Date, timeZone = "Europe/Podgorica"): string {
  return new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", timeZone }).format(d);
}
