export function getSupabaseConfig(): {
  url: string;
  publishableKey: string;
} | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !publishableKey) return null;

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return { url, publishableKey };
  } catch {
    return null;
  }
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

export function getSiteTitle(): string {
  return process.env.NEXT_PUBLIC_SITE_TITLE?.trim() || "가소성 — Blog";
}

export function isOwnerUser(
  user: { email?: string | null } | null | undefined
): boolean {
  if (!user) return false;
  const configuredOwnerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
  if (!configuredOwnerEmail) return false;
  return user.email?.trim().toLowerCase() === configuredOwnerEmail;
}
