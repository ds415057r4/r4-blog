import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <div className="glass-card rounded-3xl p-8">
        <p className="font-mono text-xs tracking-widest text-sky-400">404</p>
        <h1 className="mt-2 text-xl font-semibold text-zinc-900 dark:text-zinc-100">
          찾을 수 없는 기록입니다
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
          삭제되었거나 비공개 상태의 글일 수 있습니다.
        </p>
        <Link
          href="/"
          className="prismatic-border mt-6 inline-flex items-center justify-center rounded-full border border-zinc-300 px-5 py-2 text-xs font-medium text-zinc-800 transition hover:bg-zinc-100 dark:border-white/15 dark:text-zinc-100 dark:hover:bg-white/[0.06]"
        >
          타임라인으로 돌아가기
        </Link>
      </div>
    </div>
  );
}
