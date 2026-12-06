import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/server/admin";

// Founder-only area: demo pages for studios you contact, and billing.
// English only on purpose: no business owner ever sees it.
export const metadata = { title: "Admin", robots: { index: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex-1 flex flex-col">
      <header className="sticky top-0 z-20 border-b glass-bar">
        <div className="mx-auto max-w-6xl px-4 h-14 flex items-center gap-4">
          <Link href="/admin" className="display text-[18px]">
            Termin <span className="text-muted font-normal">admin</span>
          </Link>
          <nav className="flex gap-1 text-sm font-semibold">
            <Link href="/admin" className="rounded-full px-3.5 py-1.5 text-muted hover:text-ink hover:bg-surface-2 transition-colors">
              Businesses
            </Link>
            <Link href="/admin/new" className="rounded-full px-3.5 py-1.5 text-muted hover:text-ink hover:bg-surface-2 transition-colors">
              New demo page
            </Link>
          </nav>
          <Link href="/dashboard" className="ml-auto btn-ghost btn-sm">
            Dashboard
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Suspense fallback={<div className="h-96 rounded-2xl bg-surface-2 animate-pulse" />}>
          <Gate>{children}</Gate>
        </Suspense>
      </main>
    </div>
  );
}

async function Gate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return children;
}
