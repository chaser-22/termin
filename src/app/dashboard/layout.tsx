import { Suspense } from "react";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { ExternalLink, LogOut, Shield } from "lucide-react";
import { businesses, staff } from "@/db/schema";
import { getDict } from "@/i18n/server";
import { logout } from "@/app/actions";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { requireUser } from "@/lib/server/auth";
import { PageBrand } from "@/components/PageBrand";
import { db } from "@/lib/server/db";
import { appOrigin } from "@/lib/server/url";
import { DashNav, type NavItem } from "./DashNav";
import { isAdminEmail, managedBusiness } from "@/lib/server/admin";
import { stopManaging } from "@/app/admin/actions";

export const metadata = { title: "Dashboard", robots: { index: false } };

// Desktop: a fixed sidebar (brand, the business, nav, account) beside the page.
// Phones: a slim top bar and the nav as a tab bar at the bottom, like an app.
export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="flex-1 lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <Suspense fallback={<div className="h-14 border-b border-line lg:h-auto lg:border-b-0 lg:border-r" />}>
        <Shell />
      </Suspense>
      <main className="mx-auto w-full max-w-[1400px] min-w-0 px-4 pt-5 pb-28 sm:px-6 lg:px-8 lg:pt-7 lg:pb-10"><Suspense fallback={null}>
          <ManagingBar />
        </Suspense>
        {children}
      </main>
    </div>
  );
}

async function Shell() {
  const user = await requireUser();
  const { locale, t } = await getDict();
  const d = await db();
  const managed = await managedBusiness();
  const business = managed ?? (await d.query.businesses.findFirst({ where: eq(businesses.ownerId, user.id) }));
  // A one-person business only needs its hours there, so the tab is named that way
  const team = business ? await d.select({ id: staff.id }).from(staff).where(eq(staff.businessId, business.id)) : [];
  const origin = await appOrigin();
  const pageUrl = business ? `${origin}/${business.slug}` : null;
  const items: NavItem[] = business
    ? [
        ...(managed ? [] : [{ href: "/dashboard", label: t.dash.calendar, icon: "calendar" as const }]),
        { href: "/dashboard/services", label: t.dash.services, icon: "services" },
        {
          href: "/dashboard/staff",
          label: business.type === "court" ? t.dash.navCourts : business.type === "rental" ? t.dash.navRentals : team.length > 1 ? t.dash.staff : t.dash.hours,
          icon: business.type === "court" || business.type === "rental" ? "resources" : team.length > 1 ? "team" : "hours",
        },
        { href: "/dashboard/settings", label: t.dash.settings, icon: "settings" },
      ]
    : [];
  const admin = process.env.ADMIN_EMAILS && isAdminEmail(user.email);
  const initial = (business?.name ?? t.appName).trim().charAt(0).toUpperCase();

  return (
    <>
      {business && <PageBrand brand={business.brandColor} />}

      {/* ---- desktop sidebar */}
      <aside className="dash-side sticky top-0 z-20 hidden h-dvh flex-col border-r border-line/70 px-4 pt-6 pb-5 lg:flex" style={{ viewTransitionName: "app-header" }}>
        <Link href="/dashboard" className="display px-2 text-[24px] tracking-[-0.04em]">
          {t.appName}
        </Link>
        {business && pageUrl && (
          <div className="mt-6 rounded-2xl border border-line/70 bg-surface/70 p-3">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-ink display text-[18px]">{initial}</span>
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-[14.5px] font-semibold">{business.name}</span>
                <span className="block truncate text-[12px] text-muted">{pageUrl.replace(/^https?:\/\//, "")}</span>
              </span>
            </div>
            <a href={`/${business.slug}`} target="_blank" rel="noreferrer" className="mt-3 flex h-9 items-center justify-center gap-1.5 rounded-xl bg-accent-soft text-[13px] font-semibold text-accent transition hover:brightness-110">
              {t.dash.viewPage} <ExternalLink className="size-3.5" />
            </a>
          </div>
        )}
        <DashNav items={items} variant="side" className="mt-6" />
        <div className="mt-auto space-y-3 border-t border-line/70 pt-4">
          {admin && (
            <Link href="/admin" className="flex h-10 items-center gap-3 rounded-xl px-3 text-[14px] font-semibold text-muted transition hover:bg-surface-2 hover:text-ink">
              <Shield className="size-[18px]" /> Admin
            </Link>
          )}
          <LanguageSwitch current={locale} />
          <div className="flex items-center gap-2 px-1">
            <span className="min-w-0 flex-1 truncate text-[12.5px] text-muted">{user.email}</span>
            <form action={logout}>
              <button className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold text-muted transition hover:bg-surface-2 hover:text-ink cursor-pointer" title={t.auth.logout}>
                <LogOut className="size-4" /> {t.auth.logout}
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* ---- phones and tablets: top bar */}
      <header className="sticky top-0 z-20 border-b glass-bar lg:hidden" style={{ viewTransitionName: "app-header" }}>
        <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
          <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-accent-ink display text-[15px]">{initial}</span>
            <span className="truncate text-[15px] font-semibold">{business?.name ?? t.appName}</span>
          </Link>
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            {business && (
              <a href={`/${business.slug}`} target="_blank" rel="noreferrer" aria-label={t.dash.viewPage} className="grid size-8 place-items-center rounded-lg border border-line bg-surface text-muted hover:text-ink">
                <ExternalLink className="size-4" />
              </a>
            )}
            <LanguageSwitch current={locale} id="-bar" />
            <form action={logout}>
              <button aria-label={t.auth.logout} className="grid size-8 place-items-center rounded-lg border border-line bg-surface text-muted hover:text-ink cursor-pointer">
                <LogOut className="size-4" />
              </button>
            </form>
          </div>
        </div>
      </header>
      {business && <DashNav items={items} variant="bottom" />}
    </>
  );
}

/** Founder only (admin pages are English): whose page is open, and the way back */
async function ManagingBar() {
  const business = await managedBusiness();
  if (!business) return null;
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-warn-soft px-4 py-3 text-sm text-warn">
      <span>
        Editing <strong>{business.name}</strong> (/{business.slug}). Their bookings stay private.
      </span>
      <form action={stopManaging}>
        <button className="btn-secondary btn-sm">Done</button>
      </form>
    </div>
  );
}
