import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { User } from "@supabase/supabase-js";
import { getSupabaseConfig, isOwnerUser } from "./config";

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
}> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { user: null, isOwner: false };
  }

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return {
      user,
      isOwner: isOwnerUser(user),
    };
  } catch {
    return { user: null, isOwner: false };
  }
}
