import { timingSafeEqual } from "node:crypto";
import { sendDueReminders } from "@/lib/server/notify";
import { sendRenewalReminders } from "@/lib/server/billing";
import { appOrigin } from "@/lib/server/url";

function authorized(header: string | null) {
  const secret = process.env.CRON_SECRET;
  // Without a secret, only in development (so you can open it in the browser)
  if (!secret) return process.env.NODE_ENV !== "production";
  const want = Buffer.from(`Bearer ${secret}`);
  const got = Buffer.from(header ?? "");
  return got.length === want.length && timingSafeEqual(got, want);
}

// GET /api/cron/reminders → { sent: n, renewals: n }
// Client reminders for tomorrow's bookings, and owners' renewal pro-formas.
// Vercel Cron calls this (see vercel.json) with "Authorization: Bearer <CRON_SECRET>".
export async function GET(request: Request) {
  if (!authorized(request.headers.get("authorization"))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const origin = await appOrigin();
  const sent = await sendDueReminders(origin);
  const renewals = await sendRenewalReminders(origin);
  return Response.json({ sent, renewals }, { headers: { "Cache-Control": "no-store" } });
}
