import Link from "next/link";
import { and, desc, eq, isNull } from "drizzle-orm";
import { Plus } from "lucide-react";
import { businesses, invites, invoices, users } from "@/db/schema";
import { requireAdmin } from "@/lib/server/admin";
import { db } from "@/lib/server/db";
import { PLANS, formatDay } from "@/lib/plans";

/** Every business with where it stands: draft, trial, paid or expired. */
export default async function AdminHome() {
  await requireAdmin();
  const d = await db();
  const rows = await d
    .select({ business: businesses, ownerEmail: users.email })
    .from(businesses)
    .innerJoin(users, eq(users.id, businesses.ownerId))
    .orderBy(desc(businesses.createdAt));
  const open = await d
    .select({ businessId: invoices.businessId })
    .from(invoices)
    .where(and(eq(invoices.kind, "proforma"), isNull(invoices.paidAt), isNull(invoices.voidedAt)));
  const unclaimed = await d.select({ businessId: invites.businessId, code: invites.code }).from(invites).where(isNull(invites.usedAt));
  const now = new Date();

  const counts = {
    draft: rows.filter((r) => r.business.draft).length,
    trial: rows.filter((r) => !r.business.draft && !r.business.paidUntil && r.business.trialEndsAt && r.business.trialEndsAt > now).length,
    paying: rows.filter((r) => r.business.paidUntil && r.business.paidUntil > now).length,
    asking: rows.filter((r) => askedToContinue(r.business)).length,
  };

  return (
    <div className="space-y-5 stagger">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display text-[40px]">Businesses</h1>
          <p className="text-sm text-muted">
            {counts.draft} demo pages waiting · {counts.trial} on trial · {counts.paying} paying
            {counts.asking > 0 && <span className="font-semibold text-warn"> · {counts.asking} asked to continue</span>}
          </p>
        </div>
        <Link href="/admin/new" className="btn-primary">
          <Plus className="size-4" /> New demo page
        </Link>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-muted">
            <tr className="border-b border-line">
              <th className="px-4 py-2.5 font-medium">Business</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 font-medium">Plan</th>
              <th className="px-4 py-2.5 font-medium">Owner</th>
              <th className="px-4 py-2.5 font-medium" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line/50">
            {rows.map(({ business: b, ownerEmail }) => {
              const status = statusOf(b, now);
              const unpaid = open.filter((o) => o.businessId === b.id).length;
              const invite = unclaimed.find((i) => i.businessId === b.id);
              return (
                <tr key={b.id} className="enter hover:bg-surface/60 transition-colors">
                  <td className="px-4 py-3">
                    <Link href={`/admin/${b.id}`} className="font-semibold hover:text-accent transition-colors">
                      {b.name}
                    </Link>
                    <span className="block text-xs text-muted">
                      /{b.slug} · {b.type}
                      {b.instagram ? ` · @${b.instagram}` : ""}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`chip ${status.tone}`}>{status.label}</span>
                    {unpaid > 0 && <span className="chip ml-1.5 bg-warn-soft text-warn">{unpaid} unpaid</span>}
                    {askedToContinue(b) && <span className="chip ml-1.5 bg-warn-soft text-warn">Asked to continue {formatDay(b.continueRequestedAt!)}</span>}
                  </td>
                  <td className="px-4 py-3">{b.plan ? PLANS[b.plan].name.en : <span className="text-muted">—</span>}</td>
                  <td className="px-4 py-3 text-muted">{b.draft ? "not claimed yet" : ownerEmail}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {invite && <span className="text-xs text-muted mr-3">/p/{invite.code}</span>}
                    <Link href={`/admin/${b.id}`} className="btn-secondary btn-sm">
                      Open
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Pressed "Continue with Termin" and hasn't paid yet: waiting to hear from you */
const askedToContinue = (b: typeof businesses.$inferSelect) => !!b.continueRequestedAt && !b.paidUntil;

function statusOf(b: typeof businesses.$inferSelect, now: Date): { label: string; tone: string } {
  if (b.draft) return { label: "Demo page", tone: "bg-surface-2 text-muted" };
  if (b.paidUntil && b.paidUntil > now) return { label: `Paid until ${formatDay(b.paidUntil)}`, tone: "bg-ok-soft text-ok" };
  if (b.paidUntil) return { label: `Expired ${formatDay(b.paidUntil)}`, tone: "bg-danger-soft text-danger" };
  if (b.trialEndsAt && b.trialEndsAt > now) {
    const days = Math.ceil((b.trialEndsAt.getTime() - now.getTime()) / 86_400_000);
    return { label: `Trial · ${days} day${days === 1 ? "" : "s"} left`, tone: days <= 3 ? "bg-warn-soft text-warn" : "bg-accent-soft text-accent" };
  }
  if (b.trialEndsAt) return { label: `Trial ended ${formatDay(b.trialEndsAt)}`, tone: "bg-danger-soft text-danger" };
  return { label: "No trial set", tone: "bg-surface-2 text-muted" };
}
