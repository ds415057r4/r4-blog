import type { SupabaseClient, User } from "@supabase/supabase-js";
import { isOwnerUser } from "./config";

export async function getOwnerAccess(
  auth: Pick<SupabaseClient["auth"], "getClaims">,
  user: Pick<User, "id" | "email"> | null
): Promise<"visitor" | "mfa-required" | "owner"> {
  if (!user || !isOwnerUser(user)) return "visitor";

  try {
    const { data, error } = await auth.getClaims();
    if (!error && data?.claims.sub === user.id && data.claims.aal === "aal2") {
      return "owner";
    }
  } catch {
    // An unavailable or invalid token cannot grant owner access.
  }

  return "mfa-required";
}
