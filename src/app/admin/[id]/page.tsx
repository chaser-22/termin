import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, isNull } from "drizzle-orm";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { z } from "zod";
import { businesses, invites, invoices, users } from "@/db/schema";
import { SubmitButton } from "@/components/SubmitButton";
import { requireAdmin } from "@/lib/server/admin";
import { db } from "@/lib/server/db";
import { appOrigin } from "@/lib/server/url";
import { PLANS, formatDay, formatEur } from "@/lib/plans";
import { dateKeyOf } from "@/lib/time";
import { markPaid, resendProforma, setTrialEnd, startManaging, voidInvoice } from "../actions";
import { ProformaForm } from "./ProformaForm";

export default async function AdminBusiness({ params }: PageProps<"/admin/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const d = await db();
  const [row] = await d
    .select({ business: businesses, ownerEmail: users.email })
    .from(businesses)
    .innerJoin(users, eq(users.id, businesses.ownerId))
    .where(eq(businesses.id, id));
  if (!row) notFound();
  const { business: b, ownerEmail } = row;
  const [docs, invite] = await Promise.all([
    d.select().from(invoices).where(eq(invoices.businessId, b.id)).orderBy(desc(invoices.createdAt)),
    d.query.invites.findFirst({ where: and(eq(invites.businessId, b.id), isNull(invites.usedAt)) }),
  ]);
  const origin = await appOrigin();
  const now = new Date();

  return (
    <div className="space-y-5 max-w-4xl stagger">
      <div>
        <Link href="/admin" className="btn-ghost btn-sm -ml-2">
          <ArrowLeft className="size-4" /> Businesses
        </Link>
        <h1 className="display text-[36px] mt-2">{b.name}</h1>
        <p className="text-sm text-muted">
          {b.type} · {b.city ?? "no city"} · {b.draft ? "demo page, not claimed yet" : ownerEmail}
          {b.instagram ? ` · @${b.instagram}` : ""}
        </p>
      </div>

      <section className="card p-5 grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 text-sm">
          <p className="font-semibold">Status</p>
          <p>
            Plan: {b.plan ? PLANS[b.plan].name.en : "none"}
            <br />
            Paid until: {b.paidUntil ? <span className={b.paidUntil > now ? "text-ok font-semibold" : "text-danger font-semibold"}>{formatDay(b.paidUntil)}</span> : "—"}
            <br />
            Trial until: {b.trialEndsAt ? formatDay(b.trialEndsAt) : "—"}
          </p>
          <p className="flex flex-wrap gap-2 pt-1">
            {invite ? (
              <a href={`${origin}/p/${invite.code}`} target="_blank" rel="noreferrer" className="btn-secondary btn-sm">
                Invite link <ExternalLink className="size-3.5" />
              </a>
            ) : (
              <a href={`${origin}/${b.slug}`} target="_blank" rel="noreferrer" className="btn-secondary btn-sm">
                Booking page <ExternalLink className="size-3.5" />
              </a>
            )}
          </p>
          <form action={startManaging.bind(null, b.id)}>
            <SubmitButton className="btn-primary btn-sm">Edit services, hours and settings</SubmitButton>
          </form>
        </div>
        <form action={setTrialEnd.bind(null, b.id)} className="space-y-2">
          <label className="block">
            <span className="label">Trial ends</span>
            <input name="trialEnd" type="date" defaultValue={b.trialEndsAt ? dateKeyOf(b.trialEndsAt, b.timezone) : ""} className="input tabular-nums" />
          </label>
          <SubmitButton className="btn-secondary btn-sm">Save trial date</SubmitButton>
        </form>
      </section>

      <section className="card p-5 space-y-3">
        <h2 className="font-semibold">New pro-forma invoice</h2>
        <ProformaForm businessId={b.id} defaultPlan={b.plan ?? (["court", "rental"].includes(b.type) ? "sezona" : ["dentist", "clinic"].includes(b.type) ? "klinika" : "studio")} />
      </section>

      <section className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-muted">
            <tr className="border-b border-line">
              <th className="px-4 py-2.5 font-medium">Number</th>
              <th className="px-4 py-2.5 font-medium">Period</th>
              <th className="px-4 py-2.5 font-medium">Total</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 font-medium" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line/50">
            {docs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-muted">
                  No invoices yet.
                </td>
              </tr>
            )}
            {docs.map((inv) => {
              const open = inv.kind === "proforma" && !inv.paidAt && !inv.voidedAt;
              return (
                <tr key={inv.id} className={`enter ${inv.voidedAt ? "opacity-50" : ""}`}>
                  <td className="px-4 py-3">
                    <span className="font-semibold tabular-nums">{inv.number}</span>
                    <span className="block text-xs text-muted">{inv.kind === "proforma" ? "Pro-forma" : "Invoice"} · issued {formatDay(inv.issuedAt)}</span>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-muted">
                    {formatDay(inv.periodStart)} – {formatDay(inv.periodEnd)}
                  </td>
                  <td className="px-4 py-3 tabular-nums font-semibold">{formatEur(inv.totalCents)}</td>
                  <td className="px-4 py-3">
                    {inv.voidedAt ? (
                      <span className="chip bg-surface-2 text-muted">Cancelled</span>
                    ) : inv.paidAt ? (
                      <span className="chip bg-ok-soft text-ok">Paid {formatDay(inv.paidAt)}</span>
                    ) : (
                      <span className={`chip ${inv.dueAt < now ? "bg-danger-soft text-danger" : "bg-warn-soft text-warn"}`}>Due {formatDay(inv.dueAt)}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <a href={`${origin}/invoice/${inv.publicToken}`} target="_blank" rel="noreferrer" className="btn-secondary btn-sm">
                        Open
                      </a>
                      {open && (
                        <>
                          <form action={markPaid.bind(null, inv.id)}>
                            <SubmitButton className="btn-primary btn-sm">Mark paid</SubmitButton>
                          </form>
                          <form action={resendProforma.bind(null, inv.id)}>
                            <SubmitButton className="btn-secondary btn-sm">Email</SubmitButton>
                          </form>
                          <form action={voidInvoice.bind(null, inv.id)}>
                            <SubmitButton className="btn-ghost btn-sm text-danger">Cancel</SubmitButton>
                          </form>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
