import { afterEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getOwnerAccess } from "./owner-access";

const owner = { id: "owner-id", email: "owner@example.com" };

afterEach(() => vi.unstubAllEnvs());

function authWithClaims(claims: { sub: string; aal: "aal1" | "aal2" }) {
  const getClaims = vi.fn<SupabaseClient["auth"]["getClaims"]>();
  getClaims.mockResolvedValue({
    data: {
      claims: {
        iss: "https://auth.example",
        aud: "authenticated",
        exp: 2_000_000_000,
        iat: 1_000_000_000,
        role: "authenticated",
        session_id: "test-session",
        ...claims,
      },
      header: { alg: "ES256", typ: "JWT", kid: "test-key" },
      signature: new Uint8Array(),
    },
    error: null,
  });
  return { getClaims };
}

describe("owner MFA access", () => {
  it("does not check assurance for a missing or mismatched owner identity", async () => {
    const auth = authWithClaims({ sub: owner.id, aal: "aal2" });
    vi.stubEnv("OWNER_EMAIL", "");
    expect(await getOwnerAccess(auth, owner)).toBe("visitor");
    vi.stubEnv("OWNER_EMAIL", "another@example.com");
    expect(await getOwnerAccess(auth, owner)).toBe("visitor");
    expect(auth.getClaims).not.toHaveBeenCalled();
  });

  it("requires a verified aal2 token for the same owner", async () => {
    vi.stubEnv("OWNER_EMAIL", owner.email);
    const passwordOnly = authWithClaims({ sub: owner.id, aal: "aal1" });
    const anotherUser = authWithClaims({ sub: "different-id", aal: "aal2" });
    const verified = authWithClaims({ sub: owner.id, aal: "aal2" });

    expect(await getOwnerAccess(passwordOnly, owner)).toBe("mfa-required");
    expect(await getOwnerAccess(anotherUser, owner)).toBe("mfa-required");
    expect(await getOwnerAccess(verified, owner)).toBe("owner");

    verified.getClaims.mockRejectedValueOnce(new Error("invalid token"));
    expect(await getOwnerAccess(verified, owner)).toBe("mfa-required");
  });
});
