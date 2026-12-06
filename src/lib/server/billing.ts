import "server-only";
import { and, desc, eq, isNotNull, isNull, like, lte, gt } from "drizzle-orm";
import { businesses, invoices, users, type BillingPeriod, type Invoice, type InvoiceLine, type PlanKey } from "@/db/schema";
import { DICTS } from "@/i18n/dict";
import { PAYMENT_DAYS, PERIOD_NAMES, PLANS, SETUP_FEE_CENTS, formatDay, formatEur, periodRange } from "@/lib/plans";
import { randomToken } from "./crypto";
import { db } from "./db";
import { sendEmail } from "./email";

type Tx = Parameters<Parameters<Awaited<ReturnType<typeof db>>["transaction"]>[0]>[0];
type Conn = Awaited<ReturnType<typeof db>> | Tx;

const DAY = 86_400_000;

/** Next number in the year's series: PR-2027-001 (pro-forma) or R-2027-001 (invoice). */
async function nextNumber(conn: Conn, kind: "proforma" | "invoice", at: Date): Promise<string> {
  const prefix = `${kind === "proforma" ? "PR" : "R"}-${at.getUTCFullYear()}-`;
  const [last] = await conn
    .select({ number: invoices.number })
    .from(invoices)
    .where(like(invoices.number, `${prefix}%`))
    .orderBy(desc(invoices.number))
    .limit(1);
  const n = last ? Number(last.number.slice(prefix.length)) + 1 : 1;
  return `${prefix}${String(n).padStart(3, "0")}`;
}

export type ProformaInput = {
  businessId: string;
  plan: PlanKey;
  period: BillingPeriod;
  /** Add the one-off setup fee */
  setupFee?: boolean;
  /** A different price for this plan line, e.g. the founding-studio offer (cents) */
  priceCents?: number | null;
};

/**
 * Issues a pro-forma for the next paid period. It starts when the current one
 * ends (or the trial, or today), so paying early never loses days.
 */
export async function issueProforma(input: ProformaInput): Promise<Invoice | null> {
  const plan = PLANS[input.plan];
  const listPrice = plan.prices[input.period];
  if (listPrice === undefined) return null;
  const d = await db();
  return d.transaction(async (tx) => {
    const business = await tx.query.businesses.findFirst({ where: eq(businesses.id, input.businessId) });
    if (!business) return null;
    const now = new Date();
    const from = [business.paidUntil, business.trialEndsAt, now].filter((x): x is Date => !!x && x > now).sort((a, b) => b.getTime() - a.getTime())[0] ?? now;
    const { start, end } = periodRange(input.period, from);
    const t = DICTS.me;
    const lines: InvoiceLine[] = [
      {
        label: `Termin ${plan.name.me} – ${PERIOD_NAMES[input.period].me}, ${formatDay(start)} – ${formatDay(end)}`,
        amountCents: input.priceCents ?? listPrice,
      },
    ];
    if (input.setupFee) lines.push({ label: t.billing.setupFee, amountCents: SETUP_FEE_CENTS });
    const [row] = await tx
      .insert(invoices)
      .values({
        businessId: business.id,
        kind: "proforma",
        number: await nextNumber(tx, "proforma", now),
        plan: input.plan,
        period: input.period,
        periodStart: start,
        periodEnd: end,
        lines,
        totalCents: lines.reduce((sum, l) => sum + l.amountCents, 0),
        buyerName: business.name,
        buyerAddress: [business.address, business.city].filter(Boolean).join(", ") || null,
        dueAt: new Date(now.getTime() + PAYMENT_DAYS * DAY),
        publicToken: randomToken(18),
      })
      .returning();
    return row;
  });
}

/**
 * The money arrived: issues the final invoice for the pro-forma and extends the
 * business's paid period. Paying twice does nothing the second time.
 */
export async function markProformaPaid(proformaId: string, paidAt = new Date()): Promise<Invoice | null> {
  const d = await db();
  return d.transaction(async (tx) => {
    const [proforma] = await tx
      .update(invoices)
      .set({ paidAt })
      .where(and(eq(invoices.id, proformaId), eq(invoices.kind, "proforma"), isNull(invoices.paidAt), isNull(invoices.voidedAt)))
      .returning();
    if (!proforma) return null;
    const [invoice] = await tx
      .insert(invoices)
      .values({
        businessId: proforma.businessId,
        kind: "invoice",
        number: await nextNumber(tx, "invoice", paidAt),
        plan: proforma.plan,
        period: proforma.period,
        periodStart: proforma.periodStart,
        periodEnd: proforma.periodEnd,
        lines: proforma.lines,
        totalCents: proforma.totalCents,
        buyerName: proforma.buyerName,
        buyerAddress: proforma.buyerAddress,
        issuedAt: paidAt,
        dueAt: paidAt,
        paidAt,
        proformaId: proforma.id,
        publicToken: randomToken(18),
      })
      .returning();
    const business = await tx.query.businesses.findFirst({ where: eq(businesses.id, proforma.businessId) });
    const paidUntil = business?.paidUntil && business.paidUntil > proforma.periodEnd ? business.paidUntil : proforma.periodEnd;
    await tx.update(businesses).set({ plan: proforma.plan, paidUntil }).where(eq(businesses.id, proforma.businessId));
    return invoice;
  });
}

export async function voidProforma(proformaId: string) {
  await (await db())
    .update(invoices)
    .set({ voidedAt: new Date() })
    .where(and(eq(invoices.id, proformaId), eq(invoices.kind, "proforma"), isNull(invoices.paidAt)));
}

export const invoiceLink = (origin: string, token: string) => `${origin}/invoice/${token}`;

async function ownerEmail(businessId: string) {
  const [row] = await (await db())
    .select({ email: users.email, name: businesses.name })
    .from(businesses)
    .innerJoin(users, eq(users.id, businesses.ownerId))
    .where(eq(businesses.id, businessId));
  return row ?? null;
}

/** Emails the owner a pro-forma with its link. Owners are local, so Montenegrin. */
export async function emailProforma(invoice: Invoice, origin: string, reminder = false): Promise<boolean> {
  const owner = await ownerEmail(invoice.businessId);
  if (!owner) return false;
  const t = DICTS.me.billing;
  return sendEmail({
    to: owner.email,
    subject: `${reminder ? t.reminderSubject : t.proformaSubject} ${invoice.number} · ${formatEur(invoice.totalCents)}`,
    text: `${reminder ? t.reminderBody.replace("{date}", formatDay(invoice.periodStart)) : t.proformaBody}\n\n${t.number}: ${invoice.number}\n${t.total}: ${formatEur(invoice.totalCents)}\n${t.due}: ${formatDay(invoice.dueAt)}\n\n${t.openLink}\n${invoiceLink(origin, invoice.publicToken)}\n`,
  });
}

/**
 * Renewals, run daily with the client reminders: 30 days before a paid period
 * ends, the owner gets the next period's pro-forma; 7 days before, a reminder
 * if it's still unpaid. Returns how many emails went out.
 */
export async function sendRenewalReminders(origin: string, now = new Date()): Promise<number> {
  const d = await db();
  let sent = 0;
  const due = await d
    .select()
    .from(businesses)
    .where(and(isNotNull(businesses.paidUntil), isNotNull(businesses.plan), eq(businesses.draft, false), gt(businesses.paidUntil, now), lte(businesses.paidUntil, new Date(now.getTime() + 30 * DAY))));
  for (const business of due) {
    const paidUntil = business.paidUntil!;
    // An open pro-forma for the period after this one?
    const open = await d.query.invoices.findFirst({
      where: and(eq(invoices.businessId, business.id), eq(invoices.kind, "proforma"), isNull(invoices.paidAt), isNull(invoices.voidedAt), gt(invoices.periodStart, new Date(paidUntil.getTime() - DAY))),
      orderBy: desc(invoices.createdAt),
    });
    if (!open) {
      // Same plan and period as last time
      const last = await d.query.invoices.findFirst({
        where: and(eq(invoices.businessId, business.id), eq(invoices.kind, "invoice")),
        orderBy: desc(invoices.periodEnd),
      });
      const proforma = await issueProforma({ businessId: business.id, plan: business.plan!, period: last?.period ?? "year" });
      if (proforma && (await emailProforma(proforma, origin))) sent++;
    } else if (!open.remindedAt && paidUntil.getTime() - now.getTime() <= 7 * DAY) {
      await d.update(invoices).set({ remindedAt: now }).where(eq(invoices.id, open.id));
      if (await emailProforma(open, origin, true)) sent++;
    }
  }
  return sent;
}
