// Sign-in codes and the send limit, against a real (in-memory) Postgres.
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as schema from "@/db/schema";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ set: () => {} }) }));
vi.mock("next/navigation", () => ({ redirect: () => {} }));
const state = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("@/lib/server/db", () => ({ db: async () => state.db }));

const { consumeLoginCode, consumeLoginToken, createLoginToken, CODE_ATTEMPTS, LINKS_PER_EMAIL_HOUR, LINKS_PER_IP_HOUR } = await import("./auth");

const email = "owner@test.me";
let client: PGlite;
let db: ReturnType<typeof drizzle<typeof schema>>;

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
  await db.delete(schema.loginTokens);
});

const wrong = (code: string) => (code === "000000" ? "111111" : "000000");

describe("sign-in code", () => {
  it("signs in once, and spends the link with it", async () => {
    const { token, code } = (await createLoginToken(email))!;
    expect(await consumeLoginCode("someone@test.me", code)).toBeNull();
    expect(await consumeLoginCode(email, code)).not.toBeNull();
    expect(await consumeLoginCode(email, code)).toBeNull();
    expect(await consumeLoginToken(token)).toBeNull();
  });

  it("stops accepting the code after too many guesses, but the link still works", async () => {
    const { token, code } = (await createLoginToken(email))!;
    for (let i = 0; i < CODE_ATTEMPTS; i++) expect(await consumeLoginCode(email, wrong(code))).toBeNull();
    expect(await consumeLoginCode(email, code)).toBeNull();
    expect(await consumeLoginToken(token)).not.toBeNull();
  });
});

describe("send limit", () => {
  it("caps links per address", async () => {
    for (let i = 0; i < LINKS_PER_EMAIL_HOUR; i++) expect(await createLoginToken(email)).not.toBeNull();
    expect(await createLoginToken(email)).toBeNull();
    expect(await createLoginToken("other@test.me")).not.toBeNull();
  });

  it("caps links per visitor across addresses", async () => {
    for (let i = 0; i < LINKS_PER_IP_HOUR; i++) expect(await createLoginToken(`a${i}@test.me`, undefined, "203.0.113.7")).not.toBeNull();
    expect(await createLoginToken("b@test.me", undefined, "203.0.113.7")).toBeNull();
    expect(await createLoginToken("b@test.me", undefined, "203.0.113.8")).not.toBeNull();
  });
});
