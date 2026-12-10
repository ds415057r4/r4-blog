"use client";

import { KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { AUTH_ACTION_CLASS, AUTH_ERROR_CLASS, AUTH_INPUT_CLASS, AUTH_LABEL_CLASS } from "./form-styles";
import { OwnerMfaForm, type AuthenticatorOption } from "./OwnerMfaForm";

interface LoginFormProps {
  stage: "demo" | "password" | "mfa" | "forbidden";
  factors: AuthenticatorOption[];
  nextPath: string;
}

export function LoginForm({ stage, factors, nextPath }: LoginFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    setLoading(true);
    setError("");

    try {
      const { error: authError } = await createBrowserSupabaseClient().auth.signInWithPassword({
        email,
        password,
      });
      if (authError) throw authError;

      form.reset();
      router.refresh();
    } catch {
      setError("이메일 또는 비밀번호가 올바르지 않습니다.");
      setLoading(false);
    }
  };

  const useAnotherAccount = async () => {
    setLoading(true);
    setError("");
    try {
      const { error: signOutError } = await createBrowserSupabaseClient().auth.signOut({ scope: "local" });
      if (signOutError) throw signOutError;
      router.refresh();
    } catch {
      setError("로그아웃하지 못했습니다. 다시 시도해 주세요.");
      setLoading(false);
    }
  };

  const Icon = stage === "mfa" ? ShieldCheck : KeyRound;

  return (
    <section aria-labelledby="login-heading" className="glass-card glass-card-static space-y-6 rounded-3xl p-6 sm:p-8">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-zinc-200/80 bg-white/70 text-zinc-600 dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-300">
          <Icon aria-hidden="true" className="size-4" />
        </span>
        <h1 id="login-heading" className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {stage === "mfa" ? "2단계 인증" : "작성자 로그인"}
        </h1>
      </div>

      {stage === "demo" && (
        <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          현재 데모 모드입니다. 작성자로 로그인하려면 Supabase 환경 변수를 설정해 주세요.
        </p>
      )}

      {stage === "password" && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <label htmlFor="login-email" className={AUTH_LABEL_CLASS}>
            이메일
            <input
              id="login-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              className={AUTH_INPUT_CLASS}
            />
          </label>
          <label htmlFor="login-password" className={AUTH_LABEL_CLASS}>
            비밀번호
            <input
              id="login-password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className={AUTH_INPUT_CLASS}
            />
          </label>
          {error && <p role="alert" className={AUTH_ERROR_CLASS}>{error}</p>}
          <button type="submit" disabled={loading} className={AUTH_ACTION_CLASS}>
            {loading && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
            {loading ? "로그인 중…" : "로그인"}
          </button>
        </form>
      )}

      {stage === "forbidden" && (
        <p role="alert" className={AUTH_ERROR_CLASS}>이 계정에는 작성자 권한이 없습니다.</p>
      )}

      {stage === "mfa" && <OwnerMfaForm factors={factors} nextPath={nextPath} />}

      {(stage === "mfa" || stage === "forbidden") && (
        <div className="space-y-3">
          {error && <p role="alert" className={AUTH_ERROR_CLASS}>{error}</p>}
          <button
            type="button"
            disabled={loading}
            onClick={useAnotherAccount}
            className="text-xs font-medium text-zinc-600 underline decoration-zinc-400/50 underline-offset-4 hover:text-zinc-900 disabled:opacity-50 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            다른 계정으로 로그인
          </button>
        </div>
      )}
    </section>
  );
}
