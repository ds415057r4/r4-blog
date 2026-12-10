import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { User } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config";
import { getOwnerAccess } from "./owner-access";

export async function createServerSupabaseClient() {
  const config = getSupabaseConfig();
  if (!config) return null;

  const cookieStore = await cookies();

  return createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Server Components cannot mutate cookies directly; handled by proxy.ts
        }
      },
    },
  });
}

export async function getSessionUser(): Promise<{
  user: User | null;
  isOwner: boolean;
  requiresMfa: boolean;
}> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { user: null, isOwner: false, requiresMfa: false };
  }

  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error) return { user: null, isOwner: false, requiresMfa: false };

    const access = await getOwnerAccess(supabase.auth, user);
    return {
      user,
      isOwner: access === "owner",
      requiresMfa: access === "mfa-required",
    };
  } catch {
    return { user: null, isOwner: false, requiresMfa: false };
  }
}
