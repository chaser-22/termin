import "server-only";
import { notFound } from "next/navigation";
import { getCurrentUser } from "./auth";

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
