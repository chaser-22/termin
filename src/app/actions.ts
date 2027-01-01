"use server";

import { eq } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { BUSINESS_TYPES, businesses, invites, users } from "@/db/schema";
import { DICTS, isLocale } from "@/i18n/dict";
import { getDict } from "@/i18n/server";
import { consumeLoginCode, consumeLoginToken, createLoginToken, LOGIN_TOKEN_MINUTES, signOut, type Activation } from "@/lib/server/auth";
import { createBusinessWithDefaults, trialEnd, uniqueSlug } from "@/lib/server/setup";
import { SETUP_TRIAL_DAYS } from "@/lib/plans";
import { cancelByToken, createBooking, getBookingByToken, moveBooking } from "@/lib/server/booking";
import { db } from "@/lib/server/db";
import { isAdminEmail } from "@/lib/server/admin";
import { emailEnabled, sendEmail } from "@/lib/server/email";
import { notifyOwner, notifyOwnerOfClientChange } from "@/lib/server/notify";
import { appOrigin } from "@/lib/server/url";
import { normalizePhone } from "@/lib/phone";
import { MAX_SERVICES } from "@/lib/services";
import { formatDateLong } from "@/lib/format";
import { dateKeyOf, formatTime } from "@/lib/time";

export async function setLanguage(locale: string) {
  if (!isLocale(locale)) return;
  (await cookies()).set("lang", locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  // Pages the browser already holds are in the old language; drop them all
  revalidatePath("/", "layout");
}

// Vercel sets this header itself, so a visitor can't fake it there
async function visitorIp() {
  return (await headers()).get("x-forwarded-for")?.split(",")[0].trim();
}

const bookSchema = z.object({
  slug: z.string().min(1),
  serviceId: z.uuid(),
  extraServiceIds: z.array(z.uuid()).max(MAX_SERVICES - 1).optional(),
  staffId: z.uuid().nullable(),
  startsAt: z.iso.datetime(),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(30),
  email: z.union([z.literal(""), z.email().max(120)]).optional(),
  note: z.string().trim().max(300).optional(),
});

export type BookState =
  | { ok: true; token: string }
  | { ok: false; error: "slot_taken" | "invalid" | "phone" | "name" | "limited" | "error" };

export async function bookAppointment(input: z.input<typeof bookSchema>): Promise<BookState> {
  // Check the fields a person types first, so the message can say which one is wrong
  if (typeof input.name !== "string" || input.name.trim().length < 2) return { ok: false, error: "name" };
  const phone = typeof input.phone === "string" ? normalizePhone(input.phone) : null;
  if (!phone) return { ok: false, error: "phone" };
  const parsed = bookSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const data = parsed.data;

  const d = await db();
  const business = await d.query.businesses.findFirst({ where: eq(businesses.slug, data.slug) });
  if (!business) return { ok: false, error: "invalid" };

  try {
    const { locale, t } = await getDict();
    const result = await createBooking({
      business,
      serviceId: data.serviceId,
      extraServiceIds: data.extraServiceIds,
      staffId: data.staffId,
      startsAt: new Date(data.startsAt),
      name: data.name,
      phone,
      email: data.email || null,
      note: data.note || null,
      source: "online",
      locale,
      ip: await visitorIp(),
    });
    // Online bookings are checked against offered times, so time off shows up as "taken"
    if (!result.ok) return { ok: false, error: result.error === "invalid" || result.error === "limited" ? result.error : "slot_taken" };

    const origin = await appOrigin();
    // Sent after the response, so slow emails don't slow the booking.
    after(() => notifyOwner(result.bookingId, origin));
    const email = data.email;
    if (email) {
      const start = new Date(data.startsAt);
      const when = `${formatDateLong(dateKeyOf(start, business.timezone), t, locale)} ${formatTime(start, business.timezone)}`;
      after(() => sendEmail({
        to: email,
        subject: `${t.booking.confirmedTitle}: ${business.name}, ${when}`,
        text: `${t.booking.confirmedTitle}\n\n${business.name}\n${when}\n${business.address ?? ""}\n\n${t.booking.saveLink}\n${origin}/booking/${result.publicToken}`,
      }));
    }
    return { ok: true, token: result.publicToken };
  } catch (err) {
    console.error("bookAppointment failed", err);
    return { ok: false, error: "error" };
  }
}

export async function cancelBooking(token: string) {
  const id = await cancelByToken(token);
  if (id) {
    const origin = await appOrigin();
    after(() => notifyOwnerOfClientChange(id, origin, "cancelled"));
  }
  revalidatePath(`/booking/${token}`);
}

const moveSchema = z.object({ token: z.string().min(10).max(64), startsAt: z.iso.datetime(), staffId: z.uuid().nullable() });

export type MoveState = { ok: true } | { ok: false; error: "slot_taken" | "invalid" };

/** The client picks a new time from their booking link; the owner hears about it. */
export async function rescheduleAppointment(input: z.input<typeof moveSchema>): Promise<MoveState> {
  const parsed = moveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const found = await getBookingByToken(parsed.data.token);
  if (!found) return { ok: false, error: "invalid" };
  const was = found.booking.startsAt;
  const result = await moveBooking({
    business: found.business,
    bookingId: found.booking.id,
    startsAt: new Date(parsed.data.startsAt),
    staffId: parsed.data.staffId,
    by: "client",
  });
  if (!result.ok) return { ok: false, error: result.error === "invalid" ? "invalid" : "slot_taken" };
  const origin = await appOrigin();
  after(() => notifyOwnerOfClientChange(result.bookingId, origin, "moved", was));
  revalidatePath(`/booking/${parsed.data.token}`);
  return { ok: true };
}

export type LoginState = { status: "idle" } | { status: "sent"; email: string; devLink?: string } | { status: "limited" } | { status: "error" };

export async function requestLoginLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = z.email().max(120).safeParse(String(formData.get("email") ?? "").trim().toLowerCase());
  if (!email.success) return { status: "error" };
  return sendLoginLink(email.data);
}

async function sendLoginLink(email: string, activation?: Activation): Promise<LoginState> {
  const created = await createLoginToken(email, activation, await visitorIp());
  if (!created) return { status: "limited" };
  const { token, code } = created;
  const link = `${await appOrigin()}/auth/verify?token=${token}`;
  const { locale } = await getDict();
  const t = DICTS[locale];
  const sent = await sendEmail({
    to: email,
    subject: `${t.appName}: ${t.auth.loginTitle}`,
    text: `${t.notify.loginEmail.replace("{c}", code).replace("{m}", String(LOGIN_TOKEN_MINUTES))}\n\n${link}\n\n${t.notify.loginEmailIgnore}\n`,
  });
  // Without an email provider in development, show the link on screen.
  const devLink = !sent && !emailEnabled() && process.env.NODE_ENV !== "production" ? link : undefined;
  return { status: "sent", email: email, devLink };
}

/** Second step of email sign-in: a button press, so link scanners can't spend the token. */
export async function confirmLogin(token: string) {
  const session = await consumeLoginToken(token);
  if (!session) redirect("/login?error=1");
  await finishLogin(session);
}

/** The other second step: the code typed on the page that asked for the email. */
export async function confirmLoginCode(_prev: { wrong: boolean }, fd: FormData): Promise<{ wrong: boolean }> {
  const parsed = z
    .object({ email: z.email().max(120), code: z.string().regex(/^\d{6}$/) })
    .safeParse({ email: fd.get("email"), code: String(fd.get("code") ?? "").replace(/\s/g, "") });
  const session = parsed.success ? await consumeLoginCode(parsed.data.email, parsed.data.code) : null;
  if (!session) return { wrong: true };
  return finishLogin(session);
}

async function finishLogin(session: { userId: string; activation: Activation | null }): Promise<never> {
  if (session.activation) await activateBusiness(session.userId, session.activation);
  // Pages fetched while signed out (e.g. a /dashboard that redirects to /login) are stale now
  revalidatePath("/", "layout");
  redirect((await isFounderOnly(session.userId)) ? "/admin" : "/dashboard");
}

/** You, signing in without a business of your own: there is nothing to set up. */
async function isFounderOnly(userId: string) {
  const d = await db();
  const user = await d.query.users.findFirst({ where: eq(users.id, userId), columns: { email: true } });
  if (!user || !isAdminEmail(user.email)) return false;
  return !(await d.query.businesses.findFirst({ where: eq(businesses.ownerId, userId), columns: { id: true } }));
}

/** First sign-in from /start: create the business (from the invite, if any) and start the trial. */
async function activateBusiness(userId: string, a: Activation) {
  const d = await db();
  if (await d.query.businesses.findFirst({ where: eq(businesses.ownerId, userId) })) return;
  // An invite for a page you pre-built: it becomes theirs, with the longer setup trial
  if (a.invite) {
    const invite = await d.query.invites.findFirst({ where: eq(invites.code, a.invite) });
    const draft = invite?.businessId ? await d.query.businesses.findFirst({ where: eq(businesses.id, invite.businessId) }) : undefined;
    if (invite && draft?.draft) {
      await d
        .update(businesses)
        .set({ ownerId: userId, draft: false, trialEndsAt: new Date(Date.now() + SETUP_TRIAL_DAYS * 86_400_000) })
        .where(eq(businesses.id, draft.id));
      await d.update(invites).set({ usedAt: new Date() }).where(eq(invites.code, invite.code));
      return;
    }
  }
  const { locale } = await getDict();
  const business = await createBusinessWithDefaults(d, {
    ownerId: userId,
    ownerName: a.name,
    name: a.name,
    slug: await uniqueSlug(d, a.name),
    type: a.type,
    locale,
    trialEndsAt: trialEnd(),
  });
  if (a.invite) await d.update(invites).set({ usedAt: new Date(), businessId: business.id }).where(eq(invites.code, a.invite));
}

const startSchema = z.object({
  email: z.email().max(120),
  invite: z.string().max(40).optional(),
  name: z.string().trim().min(2).max(80).optional(),
  type: z.enum(BUSINESS_TYPES).optional(),
});

/** /start: one form that sends the sign-in link and remembers what to create. */
export async function startTrial(_prev: LoginState, fd: FormData): Promise<LoginState> {
  const val = (k: string) => {
    const v = String(fd.get(k) ?? "").trim();
    return v === "" ? undefined : v;
  };
  const parsed = startSchema.safeParse({ email: val("email")?.toLowerCase(), invite: val("invite"), name: val("name"), type: val("type") });
  if (!parsed.success) return { status: "error" };
  const { email, invite: code } = parsed.data;
  let activation: Activation;
  if (code) {
    const d = await db();
    const invite = await d.query.invites.findFirst({ where: eq(invites.code, code) });
    if (!invite || invite.usedAt) return { status: "error" };
    activation = { name: invite.businessName, type: invite.type, invite: code };
  } else {
    return { status: "error" };
  }
  return sendLoginLink(email, activation);
}

export async function logout() {
  await signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
