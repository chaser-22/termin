import "server-only";
import { randomInt } from "node:crypto";
import { and, count, eq, gt, isNotNull, lt, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { businesses, loginTokens, sessions, users } from "@/db/schema";
import { randomToken, sha256 } from "./crypto";
import { readCookie } from "./cookies";
import { db } from "./db";

const SESSION_COOKIE = "session";
const SESSION_DAYS = 60;
export const LOGIN_TOKEN_MINUTES = 20;

export type Activation = NonNullable<typeof loginTokens.$inferSelect.activation>;

const HOUR = 3_600_000;
export const LINKS_PER_EMAIL_HOUR = 5;
export const LINKS_PER_IP_HOUR = 20;
export const CODE_ATTEMPTS = 5;

/** A new sign-in token and code, or null when this address or visitor has asked too often. */
export async function createLoginToken(email: string, activation?: Activation, ip?: string): Promise<{ token: string; code: string } | null> {
  const token = randomToken();
  const tokenHash = sha256(token);
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  const ipHash = ip ? sha256(ip) : null;
  const d = await db();
  const hourAgo = new Date(Date.now() - HOUR);
  await d.delete(loginTokens).where(lt(loginTokens.createdAt, hourAgo));
  await d.insert(loginTokens).values({
    tokenHash,
    email,
    expiresAt: new Date(Date.now() + LOGIN_TOKEN_MINUTES * 60_000),
    activation: activation ?? null,
    codeHash: sha256(tokenHash + code),
    ipHash,
  });
  // Counted after inserting, so a burst of parallel requests can't all slip under the limit
  const recent = async (match: ReturnType<typeof eq>) => {
    const [row] = await d.select({ n: count() }).from(loginTokens).where(and(match, gt(loginTokens.createdAt, hourAgo)));
    return row.n;
  };
  if ((await recent(eq(loginTokens.email, email))) > LINKS_PER_EMAIL_HOUR || (ipHash && (await recent(eq(loginTokens.ipHash, ipHash))) > LINKS_PER_IP_HOUR)) {
    await d.delete(loginTokens).where(eq(loginTokens.tokenHash, tokenHash));
    return null;
  }
  return { token, code };
}

type SignedIn = { userId: string; activation: Activation | null };

/** Spends a sign-in token. Returns null when it is unknown or expired. */
export async function consumeLoginToken(token: string): Promise<SignedIn | null> {
  return spend(sha256(token));
}

/** Signs in with the emailed code. Every guess counts, right or wrong, so codes can't be tried one by one. */
export async function consumeLoginCode(email: string, code: string): Promise<SignedIn | null> {
  const d = await db();
  const open = await d
    .update(loginTokens)
    .set({ attempts: sql`${loginTokens.attempts} + 1` })
    .where(and(eq(loginTokens.email, email), gt(loginTokens.expiresAt, new Date()), lt(loginTokens.attempts, CODE_ATTEMPTS), isNotNull(loginTokens.codeHash)))
    .returning();
  const match = open.find((row) => row.codeHash === sha256(row.tokenHash + code));
  return match ? spend(match.tokenHash) : null;
}

async function spend(tokenHash: string): Promise<SignedIn | null> {
  const d = await db();
  const [row] = await d
    .delete(loginTokens)
    .where(and(eq(loginTokens.tokenHash, tokenHash), gt(loginTokens.expiresAt, new Date())))
    .returning();
  if (!row) return null;

  const [user] = await d
    .insert(users)
    .values({ email: row.email })
    .onConflictDoUpdate({ target: users.email, set: { email: row.email } })
    .returning();

  const sessionToken = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await d.insert(sessions).values({ tokenHash: sha256(sessionToken), userId: user.id, expiresAt });
  (await cookies()).set(SESSION_COOKIE, sessionToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
  return { userId: user.id, activation: row.activation };
}

export async function getCurrentUser() {
  const token = await readCookie(SESSION_COOKIE);
  if (!token) return null;
  const d = await db();
  const [row] = await d
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, sha256(token)), gt(sessions.expiresAt, new Date())));
  return row?.user ?? null;
}

export async function signOut() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    const d = await db();
    await d.delete(sessions).where(eq(sessions.tokenHash, sha256(token)));
  }
  store.delete(SESSION_COOKIE);
  // the founder's "editing a customer" choice ends with the session
  store.delete("manage");
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** The signed-in owner's business; sends them to setup if they have none yet. */
export async function requireBusiness() {
  const user = await requireUser();
  const d = await db();
  const business = await d.query.businesses.findFirst({ where: eq(businesses.ownerId, user.id) });
  if (!business) redirect("/dashboard/setup");
  return { user, business };
}
