// Who can open a customer's page from /admin.
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ notFound: () => {} }));
const state = vi.hoisted(() => ({ cookie: undefined as string | undefined, email: "", business: { id: "b1" } }));
vi.mock("./cookies", () => ({ readCookie: async () => state.cookie }));
vi.mock("./db", () => ({ db: async () => ({ query: { businesses: { findFirst: async () => state.business } } }) }));
vi.mock("./auth", () => ({
  getCurrentUser: async () => (state.email ? { email: state.email } : null),
  requireUser: async () => ({ email: state.email }),
  requireBusiness: async () => ({ user: { email: state.email }, business: { id: "own" } }),
}));

const { managedBusiness, requireEditableBusiness } = await import("./admin");

describe("editing a customer's page", () => {
  beforeEach(() => {
    vi.stubEnv("ADMIN_EMAILS", "founder@test.me");
    state.cookie = "b1";
  });

  it("lets the admin edit the chosen business", async () => {
    state.email = "founder@test.me";
    expect(await requireEditableBusiness()).toMatchObject({ business: { id: "b1" }, managing: true });
  });

  it("ignores the cookie for anyone else, signed in or not", async () => {
    state.email = "owner@test.me";
    expect(await requireEditableBusiness()).toMatchObject({ business: { id: "own" }, managing: false });
    state.email = "";
    expect(await managedBusiness()).toBeNull();
  });

  it("gives the whole setup to the admin only", async () => {
    state.email = "owner@test.me";
    expect((await requireEditableBusiness()).full).toBe(false);
    state.email = "founder@test.me";
    expect((await requireEditableBusiness()).full).toBe(true);
  });

  it("uses your own business when none is chosen", async () => {
    state.email = "founder@test.me";
    state.cookie = undefined;
    expect(await requireEditableBusiness()).toMatchObject({ business: { id: "own" }, managing: false });
  });
});
