import {
  boolean,
  index,
  integer,
  jsonb,
  primaryKey,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name"),
  createdAt: createdAt(),
});

// One-time sign-in links, each with a 6-digit code for the same sign-in. Only hashes are stored.
export const loginTokens = pgTable("login_tokens", {
  tokenHash: text("token_hash").primaryKey(),
  email: text("email").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  // Set when the link also activates a new business (from /start)
  activation: jsonb("activation").$type<{ name: string; type: BusinessType; invite?: string }>(),
  codeHash: text("code_hash"),
  // Code guesses made against this row
  attempts: integer("attempts").notNull().default(0),
  // For the send limit
  ipHash: text("ip_hash"),
  createdAt: createdAt(),
});

export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

import type { BusinessType } from "@/lib/slug";
import type { Locale } from "@/i18n/dict";
export { BUSINESS_TYPES, type BusinessType } from "@/lib/slug";

export const businesses = pgTable("businesses", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  type: text("type").$type<BusinessType>().notNull(),
  phone: text("phone"),
  address: text("address"),
  city: text("city"),
  description: text("description"),
  timezone: text("timezone").notNull().default("Europe/Podgorica"),
  currency: text("currency").notNull().default("EUR"),
  // Key into BRANDS in src/lib/brand.ts
  brandColor: text("brand_color").notNull().default("adriatic"),
  // Booking rules
  slotStepMinutes: integer("slot_step_minutes").notNull().default(15),
  minNoticeMinutes: integer("min_notice_minutes").notNull().default(60),
  maxDaysAhead: integer("max_days_ahead").notNull().default(30),
  ownerId: uuid("owner_id")
    .notNull()
    .references(() => users.id),
  // Free trial. Nothing is locked when it ends: you extend or convert by hand.
  trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
  // Owner tapped "Continue with Termin": a manual follow-up for you
  continueRequestedAt: timestamp("continue_requested_at", { withTimezone: true }),
  // First-day checklist
  servicesSeenAt: timestamp("services_seen_at", { withTimezone: true }),
  linkSharedAt: timestamp("link_shared_at", { withTimezone: true }),
  // A page you pre-built for a studio you're contacting: not bookable or listed
  // until its owner claims it through the invite link (see /admin/new)
  draft: boolean("draft").notNull().default(false),
  instagram: text("instagram"),
  // Billing: the plan they pay for and how far it's paid (see src/lib/plans.ts)
  plan: text("plan").$type<PlanKey>(),
  paidUntil: timestamp("paid_until", { withTimezone: true }),
  createdAt: createdAt(),
});

/** A personal invitation link (/p/<code>) you send to a business owner. */
export const invites = pgTable("invites", {
  code: text("code").primaryKey(),
  businessName: text("business_name").notNull(),
  type: text("type").$type<BusinessType>().notNull(),
  businessId: uuid("business_id").references(() => businesses.id, { onDelete: "set null" }),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const staff = pgTable(
  "staff",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    // "person" (barber, therapist) or "resource" (court, room, boat). Both are
    // booked the same way: own hours, own calendar column, one booking at a time.
    kind: text("kind").$type<StaffKind>().notNull().default("person"),
    active: boolean("active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index("staff_business_idx").on(t.businessId)],
);

export const STAFF_KINDS = ["person", "resource"] as const;
export type StaffKind = (typeof STAFF_KINDS)[number];

// Which people/resources can do a service. A service with no rows here can be
// done by anyone, so businesses that never set this keep working as before.
export const serviceStaff = pgTable(
  "service_staff",
  {
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    staffId: uuid("staff_id")
      .notNull()
      .references(() => staff.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.serviceId, t.staffId] })],
);

export const services = pgTable(
  "services",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    // Price in cents; null means "price on request"
    priceCents: integer("price_cents"),
    // Places per start. 1 = an appointment; above 1 = a class or group session.
    capacity: integer("capacity").notNull().default(1),
    active: boolean("active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index("services_business_idx").on(t.businessId)],
);

// Weekly hours per staff member. Several rows on one weekday model a break.
// weekday: 1 = Monday â€¦ 7 = Sunday (ISO). Minutes are from local midnight.
export const workingHours = pgTable(
  "working_hours",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    staffId: uuid("staff_id")
      .notNull()
      .references(() => staff.id, { onDelete: "cascade" }),
    weekday: integer("weekday").notNull(),
    startMinute: integer("start_minute").notNull(),
    endMinute: integer("end_minute").notNull(),
  },
  (t) => [index("working_hours_staff_idx").on(t.staffId)],
);

// Weekly schedule for a class: "Mondays 18:00 with Ana". When a service has
// rows here it is offered only at these times, not on the working-hours grid.
export const classTimes = pgTable(
  "class_times",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    staffId: uuid("staff_id")
      .notNull()
      .references(() => staff.id, { onDelete: "cascade" }),
    weekday: integer("weekday").notNull(),
    startMinute: integer("start_minute").notNull(),
  },
  (t) => [index("class_times_service_idx").on(t.serviceId)],
);

// Time when someone can't be booked: a holiday, a doctor's visit, a closed day.
// With no staffId it covers the whole business. Existing bookings in the period
// are left alone (the owner moves or cancels them); only new bookings are refused.
export const timeOff = pgTable(
  "time_off",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    staffId: uuid("staff_id").references(() => staff.id, { onDelete: "cascade" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [index("time_off_business_time_idx").on(t.businessId, t.startsAt)],
);

export const customers = pgTable(
  "customers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    // Optional only for walk-ins added from the dashboard; online clients always give one.
    // Several walk-ins without a phone don't clash: the unique index ignores NULLs.
    phone: text("phone"),
    email: text("email"),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("customers_business_phone_idx").on(t.businessId, t.phone)],
);

export const BOOKING_STATUSES = ["confirmed", "cancelled", "no_show", "completed"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export const BOOKING_SOURCES = ["online", "walk_in", "phone"] as const;
export type BookingSource = (typeof BOOKING_SOURCES)[number];

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    staffId: uuid("staff_id")
      .notNull()
      .references(() => staff.id),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id),
    // Further services of the same visit, after serviceId (see src/lib/services.ts)
    extraServiceIds: jsonb("extra_service_ids").$type<string[]>(),
    // The name and email given for this booking. A phone number doesn't prove who
    // is typing, so an online booking never rewrites the client's record. Null on
    // older bookings, which use the record (see src/lib/client.ts).
    clientName: text("client_name"),
    clientEmail: text("client_email"),
    // Hashed address of an online booker, for the hourly limit; cleared after an hour
    ipHash: text("ip_hash"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    status: text("status").$type<BookingStatus>().notNull().default("confirmed"),
    source: text("source").$type<BookingSource>().notNull().default("online"),
    // Secret token in the customer's link to view, cancel or add to calendar
    publicToken: text("public_token").notNull().unique(),
    note: text("note"),
    // Language the customer booked in, for their reminder (null = Montenegrin)
    locale: text("locale").$type<Locale>(),
    // Set when the reminder email went out, so nobody gets two
    reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),
    createdAt: createdAt(),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  },
  (t) => [
    index("bookings_staff_time_idx").on(t.staffId, t.startsAt),
    index("bookings_business_time_idx").on(t.businessId, t.startsAt),
  ],
);

export const PLAN_KEYS = ["solo", "studio", "klinika", "sezona"] as const;
export type PlanKey = (typeof PLAN_KEYS)[number];
export const BILLING_PERIODS = ["year", "quarter", "season"] as const;
export type BillingPeriod = (typeof BILLING_PERIODS)[number];
export const INVOICE_KINDS = ["proforma", "invoice"] as const;
export type InvoiceKind = (typeof INVOICE_KINDS)[number];
export type InvoiceLine = { label: string; amountCents: number };

// Pro-forma invoices (predračun) a business pays by bank transfer, and the final
// invoices (račun) issued once they've paid. The buyer is copied in at issue time.
export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    kind: text("kind").$type<InvoiceKind>().notNull(),
    // PR-2027-001 for pro-formas, R-2027-001 for invoices
    number: text("number").notNull().unique(),
    plan: text("plan").$type<PlanKey>().notNull(),
    period: text("period").$type<BillingPeriod>().notNull(),
    periodStart: timestamp("period_start", { withTimezone: true }).notNull(),
    periodEnd: timestamp("period_end", { withTimezone: true }).notNull(),
    lines: jsonb("lines").$type<InvoiceLine[]>().notNull(),
    totalCents: integer("total_cents").notNull(),
    buyerName: text("buyer_name").notNull(),
    buyerAddress: text("buyer_address"),
    issuedAt: timestamp("issued_at", { withTimezone: true }).notNull().defaultNow(),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    voidedAt: timestamp("voided_at", { withTimezone: true }),
    // The pro-forma an invoice settles
    proformaId: uuid("proforma_id"),
    // Secret part of the link the owner opens to view and print it
    publicToken: text("public_token").notNull().unique(),
    // Renewal pro-formas: when the 7-day reminder went out
    remindedAt: timestamp("reminded_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("invoices_business_idx").on(t.businessId)],
);

export type Business = typeof businesses.$inferSelect;
export type Invoice = typeof invoices.$inferSelect;
export type Staff = typeof staff.$inferSelect;
export type Service = typeof services.$inferSelect;
export type WorkingHours = typeof workingHours.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type ClassTimeRow = typeof classTimes.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type TimeOff = typeof timeOff.$inferSelect;
