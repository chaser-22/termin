import "server-only";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { businesses } from "@/db/schema";
import { getCurrentUser, requireBusiness, requireUser } from "./auth";
import { readCookie } from "./cookies";
import { db } from "./db";

/**
 * Founder-only pages (/admin): the demo-page generator and billing.
 * ADMIN_EMAILS is a comma-separated list. In development without it, any
 * signed-in user is an admin, so it works locally out of the box.
 */
export function isAdminEmail(email: string): boolean {
  const list = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (list.length === 0) return process.env.NODE_ENV !== "production";
  return list.includes(email.toLowerCase());
}

/** The signed-in admin. Anyone else sees a plain not-found page, so the area isn't advertised. */
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || !isAdminEmail(user.email)) notFound();
  return user;
}

/** Which customer's page the founder is editing */
export const MANAGE_COOKIE = "manage";

/** The customer's business the founder opened from /admin, or null. The cookie counts only for an admin. */
export async function managedBusiness() {
  const id = await readCookie(MANAGE_COOKIE);
  if (!id) return null;
  const user = await getCurrentUser();
  if (!user || !isAdminEmail(user.email)) return null;
  return (await (await db()).query.businesses.findFirst({ where: eq(businesses.id, id) })) ?? null;
}

/**
 * For setup pages and actions only (services, staff, hours, time off, settings):
 * the customer the founder is editing, otherwise your own business. The calendar
 * and everything about bookings keep using requireBusiness, so client names and
 * phone numbers stay with the owner.
 *
 * `full` says whether the whole setup may change. Owners get only prices,
 * working hours and days off; the rest is the founder's.
 */
export async function requireEditableBusiness() {
  const managed = await managedBusiness();
  if (managed) return { user: await requireUser(), business: managed, managing: true, full: true };
  const own = await requireBusiness();
  return { ...own, managing: false, full: isAdminEmail(own.user.email) };
}
