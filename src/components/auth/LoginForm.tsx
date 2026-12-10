"use client";

import { KeyRound, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

interface LoginFormProps {
  supabaseConfigured: boolean;
  nextPath: string;
}

export function LoginForm({ supabaseConfigured, nextPath }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabaseConfigured) return;

    setLoading(true);
    setError(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        throw new Error("이메일 또는 비밀번호가 올바르지 않습니다.");
      }

      const safeNext = nextPath.startsWith("/") ? nextPath : "/";
      router.push(safeNext);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "로그인에 실패했습니다.");
      setLoading(false);
    }
  };

  if (!supabaseConfigured) {
    return (
      <div className="glass-card rounded-3xl p-7">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          <KeyRound className="h-4 w-4 text-sky-400" />
          <span>Supabase 환경 변수가 아직 설정되지 않았습니다</span>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          현재 <strong>데모 모드</strong>로 실행 중입니다. 본인 계정으로 로그인해 글을 작성하려면 루트에{" "}
          <code className="rounded bg-zinc-200 px-1.5 py-0.5 font-mono dark:bg-white/10">
            .env
          </code>{" "}
          (또는{" "}
          <code className="rounded bg-zinc-200 px-1.5 py-0.5 font-mono dark:bg-white/10">
            .env.local
          </code>
          ) 파일에 Supabase URL과 Publishable Key를 입력해 주세요.
        </p>
        <pre className="mt-4 overflow-x-auto rounded-2xl border border-zinc-200 bg-zinc-950/5 p-3 font-mono text-[11px] text-zinc-700 dark:border-white/10 dark:bg-black/40 dark:text-zinc-300">
{`NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
OWNER_EMAIL=your-email@example.com`}
        </pre>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="glass-card rounded-3xl p-7 space-y-4">
      <div className="space-y-1">
        <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          작성자 로그인
        </h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          1인 블로그 소유자 계정으로 로그인해 타임라인 기록을 관리합니다.
        </p>
      </div>

      <div>
        <label
          htmlFor="login-email"
          className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
        >
          Email
        </label>
        <input
          id="login-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="mt-1.5 w-full rounded-2xl border border-zinc-200 bg-white/80 px-4 py-2.5 text-sm text-zinc-900 focus:border-sky-400 focus:outline-none dark:border-white/10 dark:bg-black/35 dark:text-zinc-100"
        />
      </div>

      <div>
        <label
          htmlFor="login-password"
          className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
        >
          Password
        </label>
        <input
          id="login-password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="mt-1.5 w-full rounded-2xl border border-zinc-200 bg-white/80 px-4 py-2.5 text-sm text-zinc-900 focus:border-sky-400 focus:outline-none dark:border-white/10 dark:bg-black/35 dark:text-zinc-100"
        />
      </div>

      {error && (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-300">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="prismatic-border prismatic-border-always flex w-full items-center justify-center gap-2 rounded-full border border-transparent bg-zinc-900 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        <span>{loading ? "로그인 중..." : "로그인"}</span>
      </button>
    </form>
  );
}
