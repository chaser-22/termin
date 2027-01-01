// Booking rules against a real (in-memory) Postgres, with the app's migrations.
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as schema from "@/db/schema";
import { addDays, localToInstant, todayKey } from "@/lib/time";

vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("@/lib/server/db", () => ({ db: async () => state.db }));

const { createBooking, getSlots, getSlotsRange, firstFreeSlot, cancelByToken, moveBooking, getBookingByToken, ONLINE_PER_IP_HOUR, ONLINE_PER_EMAIL_HOUR, UPCOMING_PER_PHONE } = await import("./booking");

const TZ = "Europe/Podgorica";
let client: PGlite;
let db: ReturnType<typeof drizzle<typeof schema>>;
let business: schema.Business;
let ana: schema.Staff;
let ivo: schema.Staff;
let haircut: schema.Service;
// A Monday a week or more ahead, so minimum notice never interferes
let monday: string;

beforeAll(async () => {
  client = new PGlite();
  db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.join(__dirname, "../../../drizzle") });
  state.db = db;
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await db.delete(schema.timeOff);
  await db.delete(schema.classTimes);
  await db.delete(schema.serviceStaff);
  await db.delete(schema.bookings);
  await db.delete(schema.customers);
  await db.delete(schema.workingHours);
  await db.delete(schema.services);
  await db.delete(schema.staff);
  await db.delete(schema.businesses);
  await db.delete(schema.users);

  const [owner] = await db.insert(schema.users).values({ email: "owner@test.me" }).returning();
  [business] = await db.insert(schema.businesses).values({ ownerId: owner.id, name: "Test", slug: "test", type: "barber" }).returning();
  [ana, ivo] = await db
    .insert(schema.staff)
    .values([
      { businessId: business.id, name: "Ana", sortOrder: 0 },
      { businessId: business.id, name: "Ivo", sortOrder: 1 },
    ])
    .returning();
  [haircut] = await db.insert(schema.services).values({ businessId: business.id, name: "Cut", durationMinutes: 30 }).returning();
  // Both work Monday 09:00–11:00
  await db.insert(schema.workingHours).values([
    { staffId: ana.id, weekday: 1, startMinute: 540, endMinute: 660 },
    { staffId: ivo.id, weekday: 1, startMinute: 540, endMinute: 660 },
  ]);

  let d = addDays(todayKey(TZ), 7);
  while (new Date(`${d}T12:00:00Z`).getUTCDay() !== 1) d = addDays(d, 1);
  monday = d;
});

const at = (minutes: number) => localToInstant(monday, minutes, TZ);
const book = (over: Partial<Parameters<typeof createBooking>[0]> = {}) =>
  createBooking({
    business,
    serviceId: haircut.id,
    staffId: ana.id,
    startsAt: at(540),
    name: "Klijent",
    phone: "+38267000000",
    source: "online",
    ...over,
  });

describe("createBooking", () => {
  it("books a free slot and hides it from the free times", async () => {
    const res = await book();
    expect(res.ok).toBe(true);
    const free = await getSlots(business, haircut.id, ana.id, monday);
    expect(free).not.toContain(at(540).toISOString());
    expect(free).toContain(at(570).toISOString());
  });

  it("refuses the same staff member at the same time", async () => {
    expect((await book()).ok).toBe(true);
    expect(await book({ phone: "+38267111111" })).toEqual({ ok: false, error: "slot_taken" });
  });

  it("lets only one of two simultaneous requests win", async () => {
    const results = await Promise.all([book(), book({ phone: "+38267111111" })]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
  });

  it("gives 'anyone' to the next free staff member", async () => {
    await book();
    const res = await book({ staffId: null, phone: "+38267111111" });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const row = await db.query.bookings.findFirst({ where: eq(schema.bookings.id, res.bookingId) });
    expect(row?.staffId).toBe(ivo.id);
  });

  it("refuses online times outside working hours or off the grid", async () => {
    expect(await book({ startsAt: at(8 * 60) })).toEqual({ ok: false, error: "slot_taken" });
    expect(await book({ startsAt: at(540 + 7) })).toEqual({ ok: false, error: "slot_taken" });
  });

  it("allows a walk-in outside hours but not over another booking", async () => {
    await book();
    expect((await book({ source: "walk_in", startsAt: at(8 * 60) })).ok).toBe(true);
    expect(await book({ source: "walk_in", startsAt: at(540 + 15) })).toEqual({ ok: false, error: "slot_taken" });
  });

  it("refuses dates beyond the booking window", async () => {
    const far = localToInstant(addDays(todayKey(TZ), business.maxDaysAhead + 7), 540, TZ);
    expect(await book({ startsAt: far })).toEqual({ ok: false, error: "invalid" });
  });

  it("refuses a hidden service online", async () => {
    await db.update(schema.services).set({ active: false }).where(eq(schema.services.id, haircut.id));
    expect(await book()).toEqual({ ok: false, error: "invalid" });
  });

  it("refuses a staff member from another business", async () => {
    const [other] = await db.insert(schema.businesses).values({ ownerId: business.ownerId, name: "Other", slug: "other", type: "salon" }).returning();
    const [stranger] = await db.insert(schema.staff).values({ businessId: other.id, name: "X" }).returning();
    expect((await book({ staffId: stranger.id, source: "walk_in" })).ok).toBe(false);
  });

  it("keeps one customer per phone number", async () => {
    await book({ name: "Old name" });
    await book({ name: "New name", startsAt: at(600) });
    expect(await db.select().from(schema.customers)).toHaveLength(1);
  });
});

describe("someone else's phone number", () => {
  const bookingRows = () => db.select().from(schema.bookings).orderBy(schema.bookings.startsAt);

  it("never changes the client's record or their other bookings from online", async () => {
    await book({ name: "Marija", email: "marija@test.me" });
    await book({ name: "Stranger", email: "stranger@test.me", startsAt: at(600) });
    const [record] = await db.select().from(schema.customers);
    expect([record.name, record.email]).toEqual(["Marija", "marija@test.me"]);
    expect((await bookingRows()).map((b) => [b.clientName, b.clientEmail])).toEqual([
      ["Marija", "marija@test.me"],
      ["Stranger", "stranger@test.me"],
    ]);
  });

  it("doesn't add an email to a record that has none", async () => {
    await book({ name: "Marija" });
    await book({ name: "Stranger", email: "stranger@test.me", startsAt: at(600) });
    const [record] = await db.select().from(schema.customers);
    expect(record.email).toBeNull();
  });

  it("lets the business rename the client, keeping their email for the new booking", async () => {
    await book({ name: "Marija", email: "marija@test.me" });
    await book({ name: "Marija P.", source: "phone", startsAt: at(600) });
    const [record] = await db.select().from(schema.customers);
    expect(record.name).toBe("Marija P.");
    expect((await bookingRows())[1].clientEmail).toBe("marija@test.me");
  });
});

describe("online booking limits", () => {
  const phone = (n: number) => `+3826700${String(n).padStart(4, "0")}`;
  // Every quarter hour Ana is at work is free for a 15-minute service
  async function shortService() {
    const [quick] = await db.insert(schema.services).values({ businessId: business.id, name: "Quick", durationMinutes: 15 }).returning();
    return (n: number, over: Partial<Parameters<typeof createBooking>[0]> = {}) =>
      book({ serviceId: quick.id, staffId: null, startsAt: at(540 + n * 15), phone: phone(n), ...over });
  }

  it("stops one visitor after the hourly limit, even all at once", async () => {
    const quick = await shortService();
    const all = await Promise.all(Array.from({ length: ONLINE_PER_IP_HOUR + 3 }, (_, n) => quick(n % 8, { ip: "1.2.3.4", phone: phone(n) })));
    expect(all.filter((r) => r.ok)).toHaveLength(ONLINE_PER_IP_HOUR);
    // Someone else still gets through
    expect((await quick(0, { ip: "5.6.7.8", staffId: ivo.id, phone: phone(99) })).ok).toBe(ONLINE_PER_IP_HOUR < 16);
  });

  it("stops one phone number from holding too many times", async () => {
    const quick = await shortService();
    for (let n = 0; n < UPCOMING_PER_PHONE; n++) expect((await quick(n, { phone: phone(1) })).ok).toBe(true);
    expect(await quick(UPCOMING_PER_PHONE, { phone: phone(1) })).toEqual({ ok: false, error: "limited" });
    // The business can still add more for them
    expect((await quick(UPCOMING_PER_PHONE, { phone: phone(1), source: "phone" })).ok).toBe(true);
  });

  it("stops one email address from being sent confirmation after confirmation", async () => {
    const quick = await shortService();
    for (let n = 0; n < ONLINE_PER_EMAIL_HOUR; n++) expect((await quick(n, { email: "target@test.me" })).ok).toBe(true);
    expect(await quick(ONLINE_PER_EMAIL_HOUR, { email: "Target@test.me" })).toEqual({ ok: false, error: "limited" });
  });

  it("forgets the visitor's address after an hour", async () => {
    const quick = await shortService();
    await quick(0, { ip: "1.2.3.4" });
    await db.update(schema.bookings).set({ createdAt: new Date(Date.now() - 2 * 3_600_000) });
    await quick(1, { ip: "5.6.7.8" });
    const rows = await db.select().from(schema.bookings).orderBy(schema.bookings.startsAt);
    expect(rows.map((r) => r.ipHash === null)).toEqual([true, false]);
  });
});

describe("getSlotsRange", () => {
  it("matches the single-day result for every day in the range", async () => {
    await book();
    const from = addDays(monday, -3);
    const { days: range } = await getSlotsRange(business, haircut.id, null, from, 7);
    expect(Object.keys(range)).toHaveLength(7);
    for (const [date, slots] of Object.entries(range)) {
      expect(slots).toEqual(await getSlots(business, haircut.id, null, date));
    }
    expect(range[monday]).not.toHaveLength(0);
  });

  it("clips to the booking window", async () => {
    const { days: range } = await getSlotsRange(business, haircut.id, null, addDays(todayKey(TZ), -10), 31);
    expect(Object.keys(range).sort()[0]).toBe(todayKey(TZ));
  });

  it("finds the first free time", async () => {
    const first = await firstFreeSlot(business, 14);
    expect(first).not.toBeNull();
    expect(first!.start.getTime()).toBeGreaterThan(Date.now());
    expect(first!.serviceId).toBe(haircut.id);
  });
});

describe("service links", () => {
  it("only offers people or resources linked to the service", async () => {
    await db.insert(schema.serviceStaff).values({ serviceId: haircut.id, staffId: ivo.id });
    const res = await book({ staffId: null });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const row = await db.query.bookings.findFirst({ where: eq(schema.bookings.id, res.bookingId) });
    expect(row?.staffId).toBe(ivo.id);
    expect(await book({ staffId: ana.id, phone: "+38267111111", startsAt: at(600) })).toEqual({ ok: false, error: "slot_taken" });
  });

  it("lets the business book anyone from the dashboard", async () => {
    await db.insert(schema.serviceStaff).values({ serviceId: haircut.id, staffId: ivo.id });
    expect((await book({ staffId: ana.id, source: "phone" })).ok).toBe(true);
  });
});

describe("several services in one visit", () => {
  async function beard() {
    const [row] = await db.insert(schema.services).values({ businessId: business.id, name: "Beard", durationMinutes: 15, priceCents: 500 }).returning();
    return row;
  }

  it("books them back to back as one, with their names, length and price added up", async () => {
    const extra = await beard();
    const result = await book({ extraServiceIds: [extra.id] });
    expect(result.ok).toBe(true);
    const row = await getBookingByToken(result.ok ? result.publicToken : "");
    expect(row?.service.name).toBe("Cut + Beard");
    expect(row?.service.durationMinutes).toBe(45);
    expect(row?.booking.endsAt).toEqual(at(540 + 45));
    // The whole visit is taken, not just the first service
    expect(await getSlots(business, haircut.id, ana.id, monday)).not.toContain(at(570).toISOString());
  });

  it("offers only starts where everything fits", async () => {
    const extra = await beard();
    const free = await getSlots(business, [haircut.id, extra.id], ana.id, monday);
    // Open 09:00–11:00, so a 45-minute visit starts at 10:15 at the latest
    expect(free.at(-1)).toBe(at(615).toISOString());
  });

  it("goes only to someone who does all of them", async () => {
    const extra = await beard();
    await db.insert(schema.serviceStaff).values({ serviceId: extra.id, staffId: ivo.id });
    expect((await book({ extraServiceIds: [extra.id] })).ok).toBe(false);
    expect((await book({ extraServiceIds: [extra.id], staffId: null })).ok).toBe(true);
    const [booking] = await db.select().from(schema.bookings);
    expect(booking.staffId).toBe(ivo.id);
  });

  it("refuses a repeated service, a class and another business's service", async () => {
    expect((await book({ extraServiceIds: [haircut.id] })).ok).toBe(false);
    const [yoga] = await db.insert(schema.services).values({ businessId: business.id, name: "Yoga", durationMinutes: 60, capacity: 5 }).returning();
    expect((await book({ extraServiceIds: [yoga.id] })).ok).toBe(false);
    const [other] = await db.insert(schema.businesses).values({ ownerId: business.ownerId, name: "Other", slug: "other4", type: "salon" }).returning();
    const [theirs] = await db.insert(schema.services).values({ businessId: other.id, name: "Theirs", durationMinutes: 30 }).returning();
    expect((await book({ extraServiceIds: [theirs.id] })).ok).toBe(false);
  });

  it("keeps the whole length when moved", async () => {
    const extra = await beard();
    await book({ extraServiceIds: [extra.id] });
    const [before] = await db.select().from(schema.bookings);
    expect((await moveBooking({ business, bookingId: before.id, startsAt: at(600), staffId: ana.id, by: "client" })).ok).toBe(true);
    const [after] = await db.select().from(schema.bookings);
    expect(after.endsAt).toEqual(at(645));
  });
});

describe("classes", () => {
  async function makeClass(capacity: number) {
    const [yoga] = await db.insert(schema.services).values({ businessId: business.id, name: "Yoga", durationMinutes: 60, capacity }).returning();
    await db.insert(schema.classTimes).values({ serviceId: yoga.id, staffId: ana.id, weekday: 1, startMinute: 18 * 60 });
    return yoga;
  }

  it("offers only the scheduled time, with places left", async () => {
    const yoga = await makeClass(2);
    const { days, left } = await getSlotsRange(business, yoga.id, null, monday, 1);
    expect(days[monday]).toEqual([at(18 * 60).toISOString()]);
    expect(left[at(18 * 60).toISOString()]).toBe(2);
  });

  it("takes bookings until full, then refuses", async () => {
    const yoga = await makeClass(2);
    const one = await book({ serviceId: yoga.id, staffId: null, startsAt: at(18 * 60), phone: "+38267000001" });
    const two = await book({ serviceId: yoga.id, staffId: null, startsAt: at(18 * 60), phone: "+38267000002" });
    const three = await book({ serviceId: yoga.id, staffId: null, startsAt: at(18 * 60), phone: "+38267000003" });
    expect([one.ok, two.ok, three.ok]).toEqual([true, true, false]);
    const { days } = await getSlotsRange(business, yoga.id, null, monday, 1);
    expect(days[monday]).toEqual([]);
  });

  it("blocks the instructor's other services during the class", async () => {
    const yoga = await makeClass(5);
    // A 30-minute haircut can't be booked with Ana while her class runs
    await db.insert(schema.workingHours).values({ staffId: ana.id, weekday: 1, startMinute: 17 * 60, endMinute: 20 * 60 });
    expect((await book({ serviceId: yoga.id, staffId: null, startsAt: at(18 * 60) })).ok).toBe(true);
    const free = await getSlots(business, haircut.id, ana.id, monday);
    expect(free).not.toContain(at(18 * 60 + 30).toISOString());
    expect(free).toContain(at(19 * 60).toISOString());
  });
});

describe("cancelByToken", () => {
  it("cancels once and frees the time", async () => {
    const res = await book();
    if (!res.ok) throw new Error("booking failed");
    expect(await cancelByToken(res.publicToken)).toBe(res.bookingId);
    expect(await cancelByToken(res.publicToken)).toBeNull();
    expect(await getSlots(business, haircut.id, ana.id, monday)).toContain(at(540).toISOString());
  });

  it("ignores unknown tokens", async () => {
    expect(await cancelByToken("nope")).toBeNull();
  });
});

describe("time off", () => {
  const off = (from: number, to: number, staffId: string | null) =>
    db.insert(schema.timeOff).values({ businessId: business.id, staffId, startsAt: at(from), endsAt: at(to) });

  it("hides one person's free times and leaves the others", async () => {
    await off(540, 600, ana.id);
    const anaFree = await getSlots(business, haircut.id, ana.id, monday);
    expect(anaFree).not.toContain(at(540).toISOString());
    expect(anaFree).not.toContain(at(570).toISOString());
    expect(anaFree).toContain(at(600).toISOString());
    expect(await getSlots(business, haircut.id, ivo.id, monday)).toContain(at(540).toISOString());
  });

  it("closes the whole business when no one is named", async () => {
    await off(0, 1440, null);
    expect(await getSlots(business, haircut.id, null, monday)).toEqual([]);
  });

  it("refuses online bookings in it as taken, and dashboard ones as time off", async () => {
    await off(540, 600, ana.id);
    expect(await book()).toEqual({ ok: false, error: "slot_taken" });
    expect(await book({ source: "walk_in" })).toEqual({ ok: false, error: "time_off" });
  });

  it("doesn't count as a class place", async () => {
    const [yoga] = await db.insert(schema.services).values({ businessId: business.id, name: "Yoga", durationMinutes: 60, capacity: 5 }).returning();
    await db.insert(schema.classTimes).values({ serviceId: yoga.id, staffId: ana.id, weekday: 1, startMinute: 18 * 60 });
    await off(18 * 60, 19 * 60, ana.id);
    expect((await getSlotsRange(business, yoga.id, null, monday, 1)).days[monday]).toEqual([]);
  });

  it("belongs to its own business only", async () => {
    const [other] = await db.insert(schema.businesses).values({ ownerId: business.ownerId, name: "Other", slug: "other2", type: "salon" }).returning();
    await db.insert(schema.timeOff).values({ businessId: other.id, staffId: null, startsAt: at(0), endsAt: at(1440) });
    expect(await getSlots(business, haircut.id, ana.id, monday)).toContain(at(540).toISOString());
  });
});

describe("moveBooking", () => {
  async function booked(over: Partial<Parameters<typeof createBooking>[0]> = {}) {
    const res = await book(over);
    if (!res.ok) throw new Error("booking failed");
    return res.bookingId;
  }

  it("moves a client's booking to a free time and frees the old one", async () => {
    const id = await booked();
    expect(await moveBooking({ business, bookingId: id, startsAt: at(600), staffId: ana.id, by: "client" })).toEqual({ ok: true, bookingId: id });
    const free = await getSlots(business, haircut.id, ana.id, monday);
    expect(free).toContain(at(540).toISOString());
    expect(free).not.toContain(at(600).toISOString());
  });

  it("lets a booking move onto time it overlaps itself", async () => {
    const id = await booked();
    expect((await moveBooking({ business, bookingId: id, startsAt: at(555), staffId: ana.id, by: "owner" })).ok).toBe(true);
    // and the client may pick 09:30, which overlaps nothing but its own old time
    const id2 = await booked({ startsAt: at(600), phone: "+38267111111" });
    expect((await moveBooking({ business, bookingId: id2, startsAt: at(630), staffId: ana.id, by: "client" })).ok).toBe(true);
  });

  it("refuses a time someone else has", async () => {
    await booked();
    const id = await booked({ startsAt: at(600), phone: "+38267111111" });
    expect(await moveBooking({ business, bookingId: id, startsAt: at(540), staffId: ana.id, by: "owner" })).toEqual({ ok: false, error: "slot_taken" });
    expect(await moveBooking({ business, bookingId: id, startsAt: at(540), staffId: ana.id, by: "client" })).toEqual({ ok: false, error: "slot_taken" });
  });

  it("refuses the owner's move into time off, saying so", async () => {
    const id = await booked();
    await db.insert(schema.timeOff).values({ businessId: business.id, staffId: ana.id, startsAt: at(600), endsAt: at(660) });
    expect(await moveBooking({ business, bookingId: id, startsAt: at(600), staffId: ana.id, by: "owner" })).toEqual({ ok: false, error: "time_off" });
  });

  it("can hand the booking to someone else and sends its reminder again", async () => {
    const id = await booked();
    await db.update(schema.bookings).set({ reminderSentAt: new Date() }).where(eq(schema.bookings.id, id));
    expect((await moveBooking({ business, bookingId: id, startsAt: at(540), staffId: ivo.id, by: "owner" })).ok).toBe(true);
    const row = await db.query.bookings.findFirst({ where: eq(schema.bookings.id, id) });
    expect(row?.staffId).toBe(ivo.id);
    expect(row?.reminderSentAt).toBeNull();
  });

  it("won't move cancelled bookings or another business's", async () => {
    const id = await booked();
    const [other] = await db.insert(schema.businesses).values({ ownerId: business.ownerId, name: "Other", slug: "other3", type: "salon" }).returning();
    expect((await moveBooking({ business: other, bookingId: id, startsAt: at(600), staffId: null, by: "owner" })).ok).toBe(false);
    await db.update(schema.bookings).set({ status: "cancelled" }).where(eq(schema.bookings.id, id));
    expect(await moveBooking({ business, bookingId: id, startsAt: at(600), staffId: ana.id, by: "owner" })).toEqual({ ok: false, error: "invalid" });
  });
});

describe("walk-ins without a phone", () => {
  it("keeps each one as their own client", async () => {
    expect((await book({ source: "walk_in", phone: null, name: "Prvi" })).ok).toBe(true);
    expect((await book({ source: "walk_in", phone: null, name: "Drugi", startsAt: at(600) })).ok).toBe(true);
    const rows = await db.select().from(schema.customers);
    expect(rows.map((r) => r.name).sort()).toEqual(["Drugi", "Prvi"]);
  });
});
