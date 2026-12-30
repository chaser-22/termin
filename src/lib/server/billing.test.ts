// Billing rules against a real (in-memory) Postgres, with the app's migrations.
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as schema from "@/db/schema";

vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({ db: null as unknown, sent: [] as { to: string; subject: string }[] }));
vi.mock("@/lib/server/db", () => ({ db: async () => state.db }));
vi.mock("./email", () => ({
  emailEnabled: () => true,
  sendEmail: async (e: { to: string; subject: string }) => (state.sent.push(e), true),
}));

const { issueProforma, markProformaPaid, voidProforma, sendRenewalReminders } = await import("./billing");
const { createBooking } = await import("./booking");

const DAY = 86_400_000;
let client: PGlite;
let db: ReturnType<typeof drizzle<typeof schema>>;
let business: schema.Business;

beforeAll(async () => {
  client = new PGlite();
  db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.join(__dirname, "../../../drizzle") });
  state.db = db;
});
afterAll(async () => client.close());

beforeEach(async () => {
  state.sent = [];
  await db.delete(schema.invoices);
  await db.delete(schema.services);
  await db.delete(schema.staff);
  await db.delete(schema.businesses);
  await db.delete(schema.users);
  const [owner] = await db.insert(schema.users).values({ email: "owner@test.me" }).returning();
  [business] = await db.insert(schema.businesses).values({ ownerId: owner.id, name: "Studio", slug: "studio", type: "nails", city: "Podgorica" }).returning();
});

const reload = async () => (await db.query.businesses.findFirst({ where: eq(schema.businesses.id, business.id) }))!;

describe("pro-formas and invoices", () => {
  it("numbers each series in order and copies the buyer", async () => {
    const a = await issueProforma({ businessId: business.id, plan: "studio", period: "year" });
    const b = await issueProforma({ businessId: business.id, plan: "studio", period: "quarter", setupFee: true });
    const year = new Date().getUTCFullYear();
    expect(a?.number).toBe(`PR-${year}-001`);
    expect(b?.number).toBe(`PR-${year}-002`);
    expect(a?.totalCents).toBe(29_000);
    expect(b?.totalCents).toBe(8_700 + 9_900);
    expect(a?.buyerName).toBe("Studio");
    expect(a?.buyerAddress).toBe("Podgorica");
  });

  it("takes a custom price and refuses a period the plan doesn't sell", async () => {
    expect((await issueProforma({ businessId: business.id, plan: "studio", period: "year", priceCents: 24_000 }))?.totalCents).toBe(24_000);
    expect(await issueProforma({ businessId: business.id, plan: "sezona", period: "year" })).toBeNull();
  });

  it("starts the paid period when the trial or the current one ends, so no days are lost", async () => {
    const trialEnd = new Date(Date.now() + 10 * DAY);
    await db.update(schema.businesses).set({ trialEndsAt: trialEnd }).where(eq(schema.businesses.id, business.id));
    const p = await issueProforma({ businessId: business.id, plan: "studio", period: "year" });
    expect(p!.periodStart.getTime()).toBe(trialEnd.getTime());
  });

  it("marks paid once: issues an invoice and extends the paid period", async () => {
    const p = (await issueProforma({ businessId: business.id, plan: "solo", period: "quarter" }))!;
    const invoice = await markProformaPaid(p.id);
    expect(invoice?.number).toBe(`R-${new Date().getUTCFullYear()}-001`);
    expect(invoice?.proformaId).toBe(p.id);
    const b = await reload();
    expect(b.plan).toBe("solo");
    expect(b.paidUntil?.getTime()).toBe(p.periodEnd.getTime());
    expect(await markProformaPaid(p.id)).toBeNull();
    expect(await db.$count(schema.invoices, eq(schema.invoices.kind, "invoice"))).toBe(1);
  });

  it("can't pay a cancelled pro-forma", async () => {
    const p = (await issueProforma({ businessId: business.id, plan: "studio", period: "year" }))!;
    await voidProforma(p.id);
    expect(await markProformaPaid(p.id)).toBeNull();
    expect((await reload()).paidUntil).toBeNull();
  });
});

describe("renewals", () => {
  async function paidFor(daysLeft: number) {
    const p = (await issueProforma({ businessId: business.id, plan: "studio", period: "year" }))!;
    await markProformaPaid(p.id);
    await db.update(schema.businesses).set({ paidUntil: new Date(Date.now() + daysLeft * DAY) }).where(eq(schema.businesses.id, business.id));
  }

  it("does nothing while more than 30 days are left", async () => {
    await paidFor(45);
    expect(await sendRenewalReminders("https://t.me")).toBe(0);
  });

  it("sends the next period's pro-forma at 30 days, once", async () => {
    await paidFor(25);
    expect(await sendRenewalReminders("https://t.me")).toBe(1);
    expect(state.sent[0].to).toBe("owner@test.me");
    expect(await sendRenewalReminders("https://t.me")).toBe(0);
    const open = await db.select().from(schema.invoices).where(eq(schema.invoices.kind, "proforma"));
    expect(open.filter((o) => !o.paidAt)).toHaveLength(1);
  });

  it("reminds once more at 7 days if it's still unpaid", async () => {
    await paidFor(25);
    await sendRenewalReminders("https://t.me");
    await db.update(schema.businesses).set({ paidUntil: new Date(Date.now() + 5 * DAY) }).where(eq(schema.businesses.id, business.id));
    expect(await sendRenewalReminders("https://t.me")).toBe(1);
    expect(state.sent.at(-1)?.subject).toContain("Podsjetnik");
    expect(await sendRenewalReminders("https://t.me")).toBe(0);
  });
});

describe("demo pages", () => {
  it("take no real bookings until claimed", async () => {
    await db.update(schema.businesses).set({ draft: true }).where(eq(schema.businesses.id, business.id));
    const [svc] = await db.insert(schema.services).values({ businessId: business.id, name: "Gel", durationMinutes: 60 }).returning();
    const res = await createBooking({
      business: await reload(),
      serviceId: svc.id,
      staffId: null,
      startsAt: new Date(Date.now() + 3 * DAY),
      name: "Klijent",
      phone: "+38267000000",
      source: "online",
    });
    expect(res).toEqual({ ok: false, error: "invalid" });
  });
});
