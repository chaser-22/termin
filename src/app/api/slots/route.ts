import { eq } from "drizzle-orm";
import { businesses } from "@/db/schema";
import { getBookingByToken, getSlotsRange } from "@/lib/server/booking";
import { db } from "@/lib/server/db";
import { MAX_SERVICES } from "@/lib/services";
import { isDateKey } from "@/lib/time";

const UUID = /^[0-9a-f-]{36}$/i;

// GET /api/slots?b=<slug>&s=<serviceId[,serviceId…]>&st=<staffId|any>&d=YYYY-MM-DD[&days=14][&x=<booking token>]
// x: a client moving their booking; its own time doesn't count as taken
// → { days: { "YYYY-MM-DD": [ISO start, …] }, left: { ISO start: places left } } (left only for classes)
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const slug = params.get("b") ?? "";
  const serviceIds = (params.get("s") ?? "").split(",");
  const staffParam = params.get("st") ?? "any";
  const date = params.get("d") ?? "";
  const days = Number(params.get("days") ?? "1");
  if (
    !slug ||
    serviceIds.length > MAX_SERVICES ||
    !serviceIds.every((id) => UUID.test(id)) ||
    !isDateKey(date) ||
    (staffParam !== "any" && !UUID.test(staffParam)) ||
    !Number.isInteger(days) ||
    days < 1 ||
    days > 31
  ) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  const d = await db();
  const business = await d.query.businesses.findFirst({ where: eq(businesses.slug, slug) });
  if (!business) return Response.json({ error: "not_found" }, { status: 404 });
  const moving = params.get("x");
  const own = moving ? await getBookingByToken(moving) : null;
  const exclude = own && own.business.id === business.id ? own.booking.id : undefined;
  const { days: range, left } = await getSlotsRange(business, serviceIds, staffParam === "any" ? null : staffParam, date, days, exclude);
  return Response.json({ days: range, left }, { headers: { "Cache-Control": "no-store" } });
}
