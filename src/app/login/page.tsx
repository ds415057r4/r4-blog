import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSessionUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const configured = isSupabaseConfigured();
  const { isOwner } = await getSessionUser();
  const resolvedParams = await searchParams;
  const nextPath =
    resolvedParams.next && resolvedParams.next.startsWith("/")
      ? resolvedParams.next
      : "/";

  if (configured && isOwner) {
    redirect(nextPath);
  }

  return (
    <div className="mx-auto max-w-md py-12">
      <LoginForm supabaseConfigured={configured} nextPath={nextPath} />
    </div>
  );
}
