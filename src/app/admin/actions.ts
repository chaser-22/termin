"use server";

// Founder-only actions. Every one checks the caller is an admin first: server
// actions can be called directly, not just from these pages.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { BILLING_PERIODS, BUSINESS_TYPES, PLAN_KEYS, businesses, invites, invoices, users } from "@/db/schema";
import { requireAdmin, MANAGE_COOKIE, managedBusiness } from "@/lib/server/admin";
import { emailProforma, issueProforma, markProformaPaid, voidProforma } from "@/lib/server/billing";
import { db } from "@/lib/server/db";
import { createBusinessWithDefaults, uniqueSlug } from "@/lib/server/setup";
import { appOrigin } from "@/lib/server/url";
import { isDateKey, localToInstant } from "@/lib/time";
import { slugify } from "@/lib/slug";

export type DraftState = { ok: true; name: string; inviteUrl: string; message: string } | { ok: false; error: string } | null;

const draftSchema = z.object({
  name: z.string().trim().min(2).max(80),
  type: z.enum(BUSINESS_TYPES),
  city: z.string().trim().max(60),
  instagram: z.string().trim().max(60),
  services: z
    .array(z.object({ name: z.string().trim().min(2).max(80), minutes: z.number().int().min(5).max(600), priceCents: z.number().int().min(0).max(1_000_000).nullable() }))
    .min(1)
    .max(40),
});

/** A ready-made page for a studio you're about to message, plus its invite link. */
export async function createDraft(_prev: DraftState, fd: FormData): Promise<DraftState> {
  await requireAdmin();
  let services: unknown;
  try {
    services = JSON.parse(String(fd.get("services") ?? "[]"));
  } catch {
    return { ok: false, error: "Services couldn't be read." };
  }
  const parsed = draftSchema.safeParse({
    name: fd.get("name"),
    type: fd.get("type"),
    city: fd.get("city") ?? "",
    instagram: String(fd.get("instagram") ?? "").replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/.*$/, ""),
    services,
  });
  if (!parsed.success) return { ok: false, error: "Check the name, type and at least one service with a length." };
  const data = parsed.data;
  const d = await db();

  // Readable but hard to guess: berbernica-marko-x7k2q9
  const code = `${slugify(data.name).slice(0, 24).replace(/-+$/, "")}-${randomBytes(6).toString("base64url").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 6)}`;
  // A stand-in owner until the studio claims the page
  const [placeholder] = await d.insert(users).values({ email: `draft+${code}@termin.invalid` }).returning();
  const business = await createBusinessWithDefaults(d, {
    ownerId: placeholder.id,
    ownerName: data.name,
    name: data.name,
    slug: await uniqueSlug(d, data.name),
    type: data.type,
    city: data.city || null,
    locale: "me",
    services: data.services.map((s) => ({ name: s.name, durationMinutes: s.minutes, priceCents: s.priceCents })),
    draft: true,
    instagram: data.instagram || null,
  });
  await d.insert(invites).values({ code, businessName: data.name, type: data.type, businessId: business.id });

  const inviteUrl = `${await appOrigin()}/p/${code}`;
  refresh();
  return { ok: true, name: data.name, inviteUrl, message: dmMessage(inviteUrl) };
}

/** The cold DM from the business case, with their page in it (written so it fits anyone sending it). */
function dmMessage(link: string) {
  return `Pozdrav! Pratim vaš profil – rad vam je stvarno odličan. Vidim da se termini kod vas zakazuju preko poruka, pa da pitam: koliko vam vremena ode na dopisivanje oko termina i koliko vam klijenata ne dođe?

Termin je online zakazivanje za crnogorske salone, i za vas je već pripremljena probna stranica sa vašim uslugama i cijenama: ${link}

Klijent zakaže za 30 sekundi i dobije podsjetnik, a vi imate kalendar za cijeli tim. Vaša stranica, vaš brend – bez konkurencije pored vas. Sve vam podesimo besplatno, a prvih 30 dana je bez ikakve obaveze. Da vam pokažem za 10 minuta kako radi?`;
}

export async function setTrialEnd(businessId: string, fd: FormData) {
  await requireAdmin();
  const date = String(fd.get("trialEnd") ?? "");
  const d = await db();
  const business = await d.query.businesses.findFirst({ where: eq(businesses.id, businessId) });
  if (!business) return;
  await d
    .update(businesses)
    .set({ trialEndsAt: isDateKey(date) ? localToInstant(date, 23 * 60 + 59, business.timezone) : null })
    .where(eq(businesses.id, businessId));
  refresh();
}

export type ProformaState = { ok?: boolean; error?: string; emailed?: boolean } | null;

const proformaSchema = z.object({
  businessId: z.uuid(),
  plan: z.enum(PLAN_KEYS),
  period: z.enum(BILLING_PERIODS),
  price: z.string().trim().max(10),
});

export async function createProforma(_prev: ProformaState, fd: FormData): Promise<ProformaState> {
  await requireAdmin();
  const parsed = proformaSchema.safeParse({ businessId: fd.get("businessId"), plan: fd.get("plan"), period: fd.get("period"), price: fd.get("price") ?? "" });
  if (!parsed.success) return { error: "Pick a plan and period." };
  const { businessId, plan, period, price } = parsed.data;
  const priceCents = price ? Math.round(Number(price.replace(",", ".")) * 100) : null;
  if (priceCents !== null && (!Number.isFinite(priceCents) || priceCents < 0)) return { error: "The price must be a number of euros." };
  const proforma = await issueProforma({ businessId, plan, period, setupFee: fd.get("setupFee") === "on", priceCents });
  if (!proforma) return { error: "That plan isn't sold for this period." };
  const emailed = fd.get("email") === "on" ? await emailProforma(proforma, await appOrigin()) : false;
  refresh();
  return { ok: true, emailed };
}

export async function markPaid(proformaId: string) {
  await requireAdmin();
  await markProformaPaid(proformaId);
  refresh();
}

export async function voidInvoice(proformaId: string) {
  await requireAdmin();
  await voidProforma(proformaId);
  refresh();
}

export async function resendProforma(proformaId: string) {
  await requireAdmin();
  const invoice = await (await db()).query.invoices.findFirst({ where: eq(invoices.id, proformaId) });
  if (invoice) await emailProforma(invoice, await appOrigin());
}

/** Opens a customer's services, staff and settings for you to edit */
export async function startManaging(businessId: string) {
  await requireAdmin();
  if (!z.uuid().safeParse(businessId).success) return;
  (await cookies()).set(MANAGE_COOKIE, businessId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 4 * 3600 });
  redirect("/dashboard/services");
}

export async function stopManaging() {
  await requireAdmin();
  const business = await managedBusiness();
  (await cookies()).delete(MANAGE_COOKIE);
  redirect(business ? `/admin/${business.id}` : "/admin");
}
