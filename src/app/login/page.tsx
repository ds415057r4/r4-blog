import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";
import { getLoginNextPath } from "@/lib/auth/login-next";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSessionUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "로그인",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const configured = isSupabaseConfigured();
  const { user, isOwner, requiresMfa } = await getSessionUser();
  const resolvedParams = await searchParams;
  const nextPath = getLoginNextPath(resolvedParams.next);

  if (configured && isOwner) {
    redirect(nextPath);
  }

  const factors = requiresMfa
    ? (user?.factors ?? [])
        .filter((factor) => factor.factor_type === "totp" && factor.status === "verified")
        .map((factor, index) => ({ id: factor.id, name: factor.friendly_name || `인증 앱 ${index + 1}` }))
    : [];
  const stage = !configured ? "demo" : requiresMfa ? "mfa" : user ? "forbidden" : "password";

  return (
    <div className="mx-auto max-w-sm py-12 sm:py-20">
      <LoginForm key={stage} stage={stage} factors={factors} nextPath={nextPath} />
    </div>
  );
}
