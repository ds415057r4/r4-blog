"use client";

import {
  Download,
  FileDown,
  Loader2,
  Pencil,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { HoldToDeleteButton } from "@/components/post/HoldToDeleteButton";

interface PostDetailActionsProps {
  postId: string;
  isOwner: boolean;
  isDemo: boolean;
}

export function PostDetailActions({
  postId,
  isOwner,
  isDemo,
}: PostDetailActionsProps) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const deleteDescriptionId = useId();

  if (!isOwner && !isDemo) {
    return null;
  }

  const handleExportMarkdown = async () => {
    setExporting(true);
    setError(null);
    try {
      const res = await fetch(`/api/posts/${postId}/export?format=md`);
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || "마크다운 내보내기에 실패했습니다.");
      }
      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") || "";
      const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
      const asciiMatch = disposition.match(/filename="([^"]+)"/i);
      const filename = utf8Match
        ? decodeURIComponent(utf8Match[1])
        : asciiMatch?.[1] || `${postId}.md`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "내보내기 중 오류가 발생했습니다."
      );
    } finally {
      setExporting(false);
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const handleDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/posts/${postId}`, { method: "DELETE" });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || "글 삭제에 실패했습니다.");
      }
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "삭제 중 오류가 발생했습니다.");
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-2 print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handlePrintPdf}
          className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white/80 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-sky-400/50 hover:text-sky-600 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-200 dark:hover:border-sky-400/40 dark:hover:text-sky-300"
        >
          <FileDown className="h-3.5 w-3.5" />
          <span>PDF 저장</span>
        </button>

        <button
          type="button"
          onClick={handleExportMarkdown}
          disabled={exporting}
          className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white/80 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-sky-400/50 hover:text-sky-600 disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-200 dark:hover:border-sky-400/40 dark:hover:text-sky-300"
        >
          {exporting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5" />
          )}
          <span>.md 내보내기</span>
        </button>

        {isOwner && !isDemo && (
          <>
            <Link
              href={`/edit/${postId}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white/80 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-zinc-300 hover:text-zinc-900 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-200 dark:hover:border-white/25 dark:hover:text-white"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>수정</span>
            </Link>

            <button
              type="button"
              onClick={() => {
                setError(null);
                setConfirmOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-500/20 dark:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>삭제</span>
            </button>
          </>
        )}
      </div>

      {error && !confirmOpen && (
        <p className="text-xs text-rose-500 dark:text-rose-400">{error}</p>
      )}

      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
        >
          <div className="glass-card glass-card-static w-full max-w-sm rounded-3xl p-6 shadow-2xl">
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              이 글을 삭제할까요?
            </h3>
            <p
              id={deleteDescriptionId}
              className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400"
            >
              삭제하려면 Enter 또는 버튼을 1초간 누르세요.
            </p>
            {error && (
              <p role="alert" className="mt-2 text-xs text-rose-500 dark:text-rose-400">
                {error}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setConfirmOpen(false);
                }}
                disabled={deleting}
                className="rounded-full border border-zinc-200 px-4 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-white/15 dark:text-zinc-300 dark:hover:bg-white/[0.06]"
              >
                취소
              </button>
              <HoldToDeleteButton
                deleting={deleting}
                describedBy={deleteDescriptionId}
                onDelete={handleDelete}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
