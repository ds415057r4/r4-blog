"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Bold,
  ChevronDown,
  ChevronUp,
  Code2,
  CornerDownLeft,
  Eye,
  Heading2,
  ImagePlus,
  Italic,
  Link2,
  Loader2,
  Quote,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { SourceCard } from "@/components/cards/SourceCard";
import { SourceSymbol } from "@/components/cards/SourceIcon";
import { EditorSelect } from "@/components/editor/EditorSelect";
import { MarkdownRenderer } from "@/components/markdown/MarkdownRenderer";
import { queuePublishCelebration } from "@/components/post/PublishCelebration";
import { optimizeImageUpload } from "@/lib/images/optimize-upload";
import { parseImagePost, serializeImagePost, type PostImage } from "@/lib/markdown/image-post";
import { detectSourceType } from "@/lib/metadata/parse-url";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { POST_IMAGE_BUCKET, POST_IMAGE_ROUTE } from "@/lib/supabase/post-images";
import { cn } from "@/lib/utils";
import type {
  MetadataResponse,
  Post,
  PostStatus,
  SeriesEpisodeFormat,
  SourceMeta,
  SourceType,
} from "@/types/post";

interface PostEditorProps {
  mode: "create" | "edit";
  initialPost?: Post;
  isDemo: boolean;
  seriesRoot?: { id: string; title: string };
  episodeFormat?: SeriesEpisodeFormat;
}

type EditorStep = 1 | 2;
type EditorTab = "write" | "split" | "preview";

const SOURCE_OPTIONS: Array<{
  type: SourceType;
  label: string;
  placeholder?: string;
}> = [
  { type: "text", label: "일반 글" },
  { type: "image", label: "이미지" },
  {
    type: "youtube",
    label: "YouTube",
    placeholder: "https://www.youtube.com/watch?v=...",
  },
  {
    type: "twitter",
    label: "Twitter",
    placeholder: "https://x.com/username/status/...",
  },
  {
    type: "github",
    label: "GitHub",
    placeholder: "https://github.com/owner/repo/pull/...",
  },
];

const TOOLBAR_ITEMS = [
  {
    label: "소제목",
    icon: Heading2,
    before: "\n## ",
    after: "\n",
    placeholder: "소제목",
  },
  { label: "굵게", icon: Bold, before: "**", after: "**", placeholder: "텍스트" },
  {
    label: "기울임",
    icon: Italic,
    before: "*",
    after: "*",
    placeholder: "텍스트",
  },
  {
    label: "인용",
    icon: Quote,
    before: "\n> ",
    after: "\n",
    placeholder: "인용문",
  },
  {
    label: "코드 블록",
    icon: Code2,
    before: "\n```ts\n",
    after: "\n```\n",
    placeholder: "// code",
  },
  {
    label: "링크",
    icon: Link2,
    before: "[",
    after: "](https://)",
    placeholder: "링크 텍스트",
  },
] as const;

const VIEW_TABS: Array<{ key: EditorTab; label: string }> = [
  { key: "write", label: "작성" },
  { key: "split", label: "분할" },
  { key: "preview", label: "미리보기" },
];

const MANUAL_INPUT_CLASS =
  "rounded-xl border border-zinc-200/80 bg-white/80 px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-sky-400 focus:outline-none dark:border-white/[0.1] dark:bg-black/40 dark:text-zinc-100 dark:placeholder:text-zinc-500";

function ManualMetaEditor({
  sourceType,
  sourceMeta,
  onUpdateField,
}: {
  sourceType: Exclude<SourceType, "text">;
  sourceMeta: Record<string, unknown>;
  onUpdateField: (key: string, value: unknown) => void;
}) {
  return (
    <div
      data-manual-meta-editor
      className="mt-3 grid gap-2.5 rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.08] dark:bg-white/[0.02] sm:grid-cols-2"
    >
      {sourceType === "youtube" && (
        <>
          <input
            type="text"
            value={String(sourceMeta.title || "")}
            onChange={(e) => onUpdateField("title", e.target.value)}
            placeholder="영상 제목"
            className={MANUAL_INPUT_CLASS}
          />
          <input
            type="text"
            value={String(sourceMeta.channelName || "")}
            onChange={(e) => onUpdateField("channelName", e.target.value)}
            placeholder="채널명"
            className={MANUAL_INPUT_CLASS}
          />
          <input
            type="text"
            value={String(sourceMeta.videoId || "")}
            onChange={(e) => onUpdateField("videoId", e.target.value)}
            placeholder="YouTube Video ID"
            className={cn(MANUAL_INPUT_CLASS, "font-mono")}
          />
        </>
      )}

      {sourceType === "twitter" && (
        <>
          <input
            type="text"
            value={String(sourceMeta.authorName || "")}
            onChange={(e) => onUpdateField("authorName", e.target.value)}
            placeholder="작성자 이름"
            className={MANUAL_INPUT_CLASS}
          />
          <input
            type="text"
            value={String(sourceMeta.authorHandle || "")}
            onChange={(e) => onUpdateField("authorHandle", e.target.value)}
            placeholder="작성자 핸들 (@ 제외)"
            className={cn(MANUAL_INPUT_CLASS, "font-mono")}
          />
          <input
            type="url"
            value={String(sourceMeta.authorAvatarUrl || "")}
            onChange={(e) => onUpdateField("authorAvatarUrl", e.target.value)}
            placeholder="작성자 프로필 이미지 URL"
            className={cn(MANUAL_INPUT_CLASS, "sm:col-span-2")}
          />
          <textarea
            rows={3}
            value={String(sourceMeta.tweetText || "")}
            onChange={(e) => onUpdateField("tweetText", e.target.value)}
            placeholder="트윗 본문"
            className={cn(MANUAL_INPUT_CLASS, "sm:col-span-2")}
          />
        </>
      )}

      {sourceType === "github" && (() => {
        const ghKind =
          sourceMeta.kind === "pr" || sourceMeta.kind === "issue"
            ? sourceMeta.kind
            : "repo";
        return (
          <>
            <EditorSelect
              value={ghKind}
              onChange={(e) => {
                const nextKind = e.target.value;
                onUpdateField("kind", nextKind);
                if (nextKind === "repo") {
                  onUpdateField("number", null);
                  onUpdateField("state", null);
                } else if (!sourceMeta.state) {
                  onUpdateField("state", "open");
                }
              }}
              aria-label="GitHub 유형"
              className="sm:col-span-2"
            >
              <option value="repo">Repository</option>
              <option value="pr">Pull Request</option>
              <option value="issue">Issue</option>
            </EditorSelect>
            <input
              type="text"
              value={String(sourceMeta.owner || "")}
              onChange={(e) => onUpdateField("owner", e.target.value)}
              placeholder="Owner (예: vercel)"
              className={cn(MANUAL_INPUT_CLASS, "font-mono")}
            />
            <input
              type="text"
              value={String(sourceMeta.repo || "")}
              onChange={(e) => onUpdateField("repo", e.target.value)}
              placeholder="Repo (예: next.js)"
              className={cn(MANUAL_INPUT_CLASS, "font-mono")}
            />
            <input
              type="text"
              value={String(sourceMeta.title || "")}
              onChange={(e) => onUpdateField("title", e.target.value)}
              placeholder="레포 / 이슈 / PR 제목"
              className={cn(MANUAL_INPUT_CLASS, "sm:col-span-2")}
            />
            {ghKind !== "repo" && (
              <>
                <input
                  type="number"
                  value={
                    typeof sourceMeta.number === "number"
                      ? sourceMeta.number
                      : ""
                  }
                  onChange={(e) =>
                    onUpdateField(
                      "number",
                      e.target.value ? Number(e.target.value) : null
                    )
                  }
                  placeholder="PR / 이슈 번호 (선택)"
                  className={cn(MANUAL_INPUT_CLASS, "font-mono")}
                />
                <EditorSelect
                  value={String(sourceMeta.state || "open")}
                  onChange={(e) => onUpdateField("state", e.target.value)}
                  aria-label="GitHub 상태"
                >
                  <option value="open">
                    {ghKind === "issue" ? "Open (open)" : "PR 올라옴 (open)"}
                  </option>
                  {ghKind === "pr" && (
                    <option value="merged">Merged (merged)</option>
                  )}
                  {ghKind === "issue" && (
                    <option value="closed">Closed (closed)</option>
                  )}
                  <option value="deleted">Deleted (deleted)</option>
                </EditorSelect>
              </>
            )}
          </>
        );
      })()}
    </div>
  );
}

async function getImageUploadSession() {
  const supabase = createBrowserSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("로그인 세션이 만료되었습니다.");
  return { supabase, userId: user.id };
}

async function uploadStoredImage(
  file: File,
  { supabase, userId }: Awaited<ReturnType<typeof getImageUploadSession>>
): Promise<PostImage> {
  if (!file.type.startsWith("image/")) throw new Error("이미지 파일만 업로드할 수 있습니다.");
  const optimized = await optimizeImageUpload(file);
  const extension = optimized.name.match(/\.([a-z\d]+)$/i)?.[1] ?? "png";
  const filePath = `${userId}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from(POST_IMAGE_BUCKET)
    .upload(filePath, optimized, { upsert: false, contentType: optimized.type });
  if (error) throw new Error(error.message);
  const alt = file.name.replace(/\.[^.]+$/, "").replace(/[\[\]\\\r\n]/g, "") || "이미지";
  return { url: `${POST_IMAGE_ROUTE}${filePath}`, alt };
}

export function PostEditor({ mode, initialPost, isDemo, seriesRoot, episodeFormat }: PostEditorProps) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const urlInputRef = useRef<HTMLInputElement | null>(null);
  const childIdRef = useRef<string | null>(null);
  const imagePickerRef = useRef<HTMLInputElement>(null);
  const imagePickerButtonRef = useRef<HTMLButtonElement>(null);
  const imageBatchRef = useRef(false);

  const [step, setStep] = useState<EditorStep>(initialPost?.source_type !== "image" && (mode === "edit" || seriesRoot) ? 2 : 1);
  const [seriesFormat, setSeriesFormat] = useState(episodeFormat ?? "long");
  const isSeriesEpisode = Boolean(seriesRoot || episodeFormat);
  const textOnlyEpisode = isSeriesEpisode && (!initialPost || initialPost.source_type === "text");
  const untitledEpisode = isSeriesEpisode && seriesFormat === "short";
  const [direction, setDirection] = useState<1 | -1>(1);

  const [sourceType, setSourceType] = useState<SourceType>(
    initialPost?.source_type ?? "text"
  );
  const isImagePost = sourceType === "image";
  const [postImages, setPostImages] = useState(() =>
    initialPost?.source_type === "image" ? parseImagePost(initialPost.content) : []
  );
  const [sourceUrl, setSourceUrl] = useState(initialPost?.source_url ?? "");
  const [fetchedForUrl, setFetchedForUrl] = useState(
    initialPost?.source_url ?? ""
  );
  const [sourceMeta, setSourceMeta] = useState<Record<string, unknown>>(
    (initialPost?.source_meta as Record<string, unknown>) ?? {}
  );
  const [title, setTitle] = useState(initialPost?.title ?? "");
  const [content, setContent] = useState(initialPost?.source_type === "image" ? "" : initialPost?.content ?? "");
  const [tags, setTags] = useState<string[]>(initialPost?.tags ?? []);
  const [tagInput, setTagInput] = useState("");

  const [editorTab, setEditorTab] = useState<EditorTab>("write");
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [metaWarning, setMetaWarning] = useState<string | null>(null);
  const [manualMetaOpen, setManualMetaOpen] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState<PostStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const toastMessage = error ?? (step === 1 ? metaWarning : null);

  const currentSourceOption =
    SOURCE_OPTIONS.find((o) => o.type === sourceType) ?? SOURCE_OPTIONS[0];
  const hasSourceMeta =
    sourceType !== "text" && !isImagePost && Object.keys(sourceMeta).length > 0;

  const goToStep = (targetStep: EditorStep) => {
    setError(null);
    if (targetStep === 2) {
      if (sourceType !== "text" && !sourceUrl.trim()) {
        setError("출처 URL을 먼저 입력해 주세요.");
        return;
      }
      if (sourceType === "text" && !title.trim()) {
        setError("일반 글은 제목을 입력해 주세요.");
        return;
      }
    }

    setDirection(targetStep >= step ? 1 : -1);
    setStep(targetStep);
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  const fetchMetadata = async (rawUrl: string, overrideType?: SourceType) => {
    const trimmed = rawUrl.trim();
    if (!trimmed) return;

    setFetchingMeta(true);
    setMetaWarning(null);
    setError(null);

    try {
      const res = await fetch("/api/metadata", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: trimmed,
          sourceType: overrideType ?? sourceType,
        }),
      });
      const data = (await res.json()) as MetadataResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "메타데이터 조회에 실패했습니다.");
      }

      setSourceType(data.sourceType);
      setSourceUrl(data.sourceUrl);
      setFetchedForUrl(trimmed);
      setSourceMeta(data.sourceMeta as Record<string, unknown>);
      if (data.warning) {
        setMetaWarning(data.warning);
        setManualMetaOpen(true);
      }
    } catch (err) {
      setMetaWarning(
        err instanceof Error
          ? err.message
          : "자동 추출에 실패했습니다. 아래 편집란에서 직접 입력해 주세요."
      );
      setManualMetaOpen(true);
    } finally {
      setFetchingMeta(false);
    }
  };

  const handleSelectSource = useCallback(
    (nextType: SourceType) => {
      setError(null);
      setSourceType(nextType);
      if (nextType === "text") {
        setMetaWarning(null);
        return;
      }
      if (sourceType !== nextType) {
        setSourceUrl("");
        setFetchedForUrl("");
        setSourceMeta({});
        setMetaWarning(null);
      }
    },
    [sourceType]
  );

  useEffect(() => {
    if (step !== 1 || isSeriesEpisode) return;

    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (
        e.key !== "Tab" ||
        e.isComposing ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey
      ) {
        return;
      }

      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-manual-meta-editor], [data-image-editor]")) {
        return;
      }

      e.preventDefault();
      const currentIndex = SOURCE_OPTIONS.findIndex(
        (opt) => opt.type === sourceType
      );
      const offset = e.shiftKey ? -1 : 1;
      const nextIndex =
        (currentIndex + offset + SOURCE_OPTIONS.length) %
        SOURCE_OPTIONS.length;
      const nextType = SOURCE_OPTIONS[nextIndex].type;

      handleSelectSource(nextType);
      requestAnimationFrame(() => {
        if (nextType === "text") {
          titleInputRef.current?.focus();
        } else if (nextType === "image") {
          imagePickerButtonRef.current?.focus();
        } else {
          urlInputRef.current?.focus();
        }
      });
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [step, sourceType, handleSelectSource, isSeriesEpisode]);

  const handleUrlChange = (nextUrl: string) => {
    setSourceUrl(nextUrl);
    if (error) setError(null);
    const detected = detectSourceType(nextUrl);
    if (detected && detected !== sourceType) {
      setSourceType(detected);
    }
  };

  const handleUrlPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").trim();
    const detected = detectSourceType(pasted);
    if (detected && detected !== "text") {
      setSourceType(detected);
      void fetchMetadata(pasted, detected);
    }
  };

  const handleUrlKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const trimmed = sourceUrl.trim();
    if (!trimmed) return;
    if (hasSourceMeta && fetchedForUrl.trim() === trimmed) {
      goToStep(2);
    } else {
      void fetchMetadata(trimmed);
    }
  };

  const insertAtCursor = (before: string, after = "", placeholder = "") => {
    const textarea = textareaRef.current;
    if (!textarea) {
      setContent((prev) => `${prev}${before}${placeholder}${after}`);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = content.slice(start, end) || placeholder;
    const updated =
      content.slice(0, start) + before + selected + after + content.slice(end);
    setContent(updated);

    requestAnimationFrame(() => {
      textarea.focus();
      const cursorStart = start + before.length;
      const cursorEnd = cursorStart + selected.length;
      textarea.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  const uploadImageFile = async (file: File) => {
    if (isDemo) {
      setError(
        "데모 모드에서는 이미지 업로드를 할 수 없습니다. Supabase 설정 후 이용해 주세요."
      );
      return;
    }
    if (!file.type.startsWith("image/")) {
      setError("이미지 파일만 업로드할 수 있습니다.");
      return;
    }

    setUploadingImage(true);
    setError(null);
    try {
      const image = await uploadStoredImage(file, await getImageUploadSession());
      insertAtCursor(`${serializeImagePost([image])}\n`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "이미지 업로드 중 오류가 발생했습니다."
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const uploadPostImages = async (files: File[]) => {
    if (!files.length || imageBatchRef.current) return;
    if (isDemo) {
      setError("데모 모드에서는 이미지 업로드를 할 수 없습니다.");
      return;
    }
    imageBatchRef.current = true;
    setUploadingImage(true);
    setError(null);
    try {
      const session = await getImageUploadSession();
      const failures: string[] = [];
      for (const file of files) {
        try {
          const image = await uploadStoredImage(file, session);
          setPostImages((images) => [...images, image]);
        } catch (error) {
          failures.push(`${file.name}: ${error instanceof Error ? error.message : "업로드 실패"}`);
        }
      }
      if (failures.length) setError(failures.join(" · "));
    } catch (error) {
      setError(error instanceof Error ? error.message : "이미지 업로드 중 오류가 발생했습니다.");
    } finally {
      imageBatchRef.current = false;
      setUploadingImage(false);
    }
  };

  const handleEditorPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const items = Array.from(e.clipboardData.items);
    const imageItem = items.find((item) => item.type.startsWith("image/"));
    if (imageItem) {
      const file = imageItem.getAsFile();
      if (file) {
        e.preventDefault();
        void uploadImageFile(file);
      }
    }
  };

  const handleEditorDrop = (e: DragEvent<HTMLTextAreaElement>) => {
    const file = Array.from(e.dataTransfer.files).find((f) =>
      f.type.startsWith("image/")
    );
    if (file) {
      e.preventDefault();
      void uploadImageFile(file);
    }
  };

  const addTag = (raw: string) => {
    const clean = raw.replace(/^#/, "").trim();
    if (!clean) return;
    setTags((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    setTagInput("");
  };

  const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag(tagInput);
    } else if (e.key === "Backspace" && !tagInput && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  };

  const handleSubmit = async (targetStatus: PostStatus) => {
    if (saving || uploadingImage || imageBatchRef.current) return;
    setError(null);
    if (isDemo) {
      setError(
        "현재 데모 모드입니다. .env에 Supabase를 연결하면 글을 실제로 저장·발행할 수 있습니다."
      );
      return;
    }

    const isTextSource = sourceType === "text";
    if (isImagePost && !postImages.length) {
      setError("이미지를 한 장 이상 추가해 주세요.");
      return;
    }
    if (isTextSource && !untitledEpisode && !title.trim()) {
      setError("일반 글은 제목을 입력해 주세요.");
      return;
    }
    if (!isTextSource && !isImagePost && !sourceUrl.trim()) {
      setError("출처 URL을 입력해 주세요.");
      setDirection(-1);
      setStep(1);
      return;
    }

    setSaving(targetStatus);
    const pendingTag = tagInput.replace(/^#/, "").trim();
    try {
      const endpoint =
        mode === "edit" && initialPost
          ? `/api/posts/${initialPost.id}`
          : "/api/posts";
      const method = mode === "edit" ? "PATCH" : "POST";
      if (seriesRoot) childIdRef.current ??= crypto.randomUUID();

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: isTextSource && !untitledEpisode ? title.trim() || null : null,
          content: isImagePost ? serializeImagePost(postImages) : content,
          source_type: sourceType,
          source_url: isTextSource || isImagePost ? null : sourceUrl.trim(),
          source_meta: isTextSource || isImagePost ? {} : sourceMeta,
          tags: pendingTag && !tags.includes(pendingTag) ? [...tags, pendingTag] : tags,
          status: targetStatus,
          ...(seriesRoot && { series_root_id: seriesRoot.id, series_child_id: childIdRef.current }),
          ...(isSeriesEpisode && { series_format: seriesFormat }),
        }),
      });

      const data = (await res.json()) as { post?: Post; error?: string };
      if (!res.ok || !data.post) {
        throw new Error(data.error || "글 저장에 실패했습니다.");
      }

      if (
        data.post.status === "published" &&
        initialPost?.status !== "published"
      ) {
        queuePublishCelebration(data.post.id);
      }

      router.push(`/posts/${data.post.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "저장 중 오류가 발생했습니다.");
      setSaving(null);
    }
  };

  const publishFromShortcut = useEffectEvent(() => {
    void handleSubmit("published");
  });

  useEffect(() => {
    if (step !== 2 && !isImagePost) return;

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (
        event.key !== "Enter" || !event.metaKey || event.shiftKey ||
        event.altKey || event.ctrlKey || event.isComposing
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) publishFromShortcut();
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [step, isImagePost]);

  const updateMetaField = (key: string, value: unknown) => {
    setSourceMeta((prev) => ({ ...prev, [key]: value }));
  };

  const stepVariants = {
    enter: (dir: 1 | -1) =>
      prefersReducedMotion
        ? { opacity: 0 }
        : { opacity: 0, x: dir > 0 ? 40 : -40 },
    center: { opacity: 1, x: 0 },
    exit: (dir: 1 | -1) =>
      prefersReducedMotion
        ? { opacity: 0 }
        : { opacity: 0, x: dir > 0 ? -40 : 40 },
  };

  const saveActions = (
    <div className="flex items-center gap-2.5">
      <button
        type="button"
        disabled={saving !== null || uploadingImage}
        onClick={() => handleSubmit("draft")}
        className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white/80 px-4 py-2 text-xs font-medium text-zinc-700 transition hover:border-zinc-300 hover:text-zinc-950 disabled:opacity-50 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-white/25 dark:hover:text-zinc-100"
      >
        {saving === "draft" && (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        )}
        <span>임시저장</span>
      </button>

      <button
        type="button"
        disabled={saving !== null || uploadingImage}
        onClick={() => handleSubmit("published")}
        aria-keyshortcuts="Meta+Enter"
        className="prismatic-border prismatic-border-always inline-flex items-center gap-1.5 rounded-full border border-transparent bg-zinc-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50 dark:bg-white/[0.12] dark:text-zinc-50 dark:hover:bg-white/[0.18]"
      >
        {saving === "published" && (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        )}
        <span>{mode === "edit" ? "수정 완료" : "발행하기"}</span>
        <kbd aria-hidden="true" className="ml-1 rounded border border-white/25 px-1.5 font-mono text-[10px] leading-4 text-white/80">
          ⌘ Enter
        </kbd>
      </button>
    </div>
  );

  return (
    <div className="post-editor flex min-h-[calc(100vh-8rem)] flex-col">
      {toastMessage && createPortal(
        <div className="pointer-events-none fixed inset-x-0 top-16 z-50 sm:top-4 print:hidden">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className={cn(
              "flex justify-center sm:ml-60",
              isDemo ? "sm:mr-[6.25rem]" : "sm:mr-[9.25rem]"
            )}>
              <motion.div
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -48 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  opacity: { duration: 0.16 },
                  y: { type: "spring", stiffness: 380, damping: 21, mass: 0.8 },
                }}
                className={cn(
                  "pointer-events-auto flex h-10 min-w-0 items-center gap-1.5 rounded-full border px-2.5 text-xs shadow-sm backdrop-blur-xl sm:px-3.5",
                  error
                    ? "border-rose-200 bg-rose-50/95 text-rose-800 dark:border-rose-500/35 dark:bg-rose-950/90 dark:text-rose-100"
                    : "border-amber-200 bg-amber-50/95 text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/90 dark:text-amber-100"
                )}
              >
                <p
                  role="alert"
                  className="max-h-full min-w-0 overflow-y-auto [overflow-wrap:anywhere]"
                  title={toastMessage}
                >
                  {toastMessage}
                </p>
                <button
                  type="button"
                  aria-label="알림 닫기"
                  onClick={() => {
                    setError(null);
                    setMetaWarning(null);
                  }}
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            </div>
          </div>
        </div>,
        document.body
      )}
      {isDemo && (
        <div className="mb-4 flex justify-end">
          <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 font-mono text-[11px] text-sky-700 dark:text-sky-300">
            데모 미리보기
          </span>
        </div>
      )}
      {isSeriesEpisode && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {seriesRoot && (
            <p className="min-w-0 text-sm text-(--text-secondary)">
              기준 글 · <Link href={`/posts/${seriesRoot.id}`} className="wrap-break-word font-medium text-(--text-primary) hover:underline">{seriesRoot.title}</Link>
            </p>
          )}
          <div role="group" aria-label="하위 글 유형" className="ml-auto flex items-center gap-2">
            <span className="text-xs text-(--text-secondary)">하위 글 유형</span>
            <div className="flex items-center gap-1 rounded-full border border-(--border-hairline) bg-(--bg-surface) p-1">
              {(["short", "long"] as const).map((format) => (
                <button
                  key={format}
                  type="button"
                  aria-pressed={format === seriesFormat}
                  disabled={saving !== null}
                  onClick={() => setSeriesFormat(format)}
                  className="navigation-control min-h-8 px-3 text-xs aria-pressed:bg-(--bg-control-selected) aria-pressed:text-(--text-primary)"
                >
                  {format === "short" ? "단문" : "장문"}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="relative -mx-1 flex flex-1 flex-col overflow-x-clip px-1 py-1">
        <AnimatePresence mode="wait" custom={direction}>
          {step === 1 && (
            <motion.section
              key="editor-step-1"
              custom={direction}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-1 flex-col pt-[max(0px,calc(50dvh-12.5rem))]"
            >
              <div className="relative -top-3 w-full space-y-8 py-4">
                {!textOnlyEpisode && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {SOURCE_OPTIONS.map((opt) => {
                      const active = sourceType === opt.type;
                      return (
                        <button
                          key={opt.type}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleSelectSource(opt.type)}
                          className={cn(
                            "inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-all",
                            active
                              ? "source-pill-selected prismatic-border prismatic-border-always border-transparent shadow-sm"
                              : "border-zinc-200/80 bg-white/70 text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-zinc-200"
                          )}
                        >
                          <SourceSymbol type={opt.type} className="h-3.5 w-3.5" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {isImagePost ? (
                  <div data-image-editor className="space-y-4">
                    <input
                      ref={imagePickerRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(event) => {
                        const files = Array.from(event.target.files ?? []);
                        event.target.value = "";
                        void uploadPostImages(files);
                      }}
                    />
                    <button
                      ref={imagePickerButtonRef}
                      type="button"
                      onClick={() => imagePickerRef.current?.click()}
                      disabled={uploadingImage || saving !== null}
                      className="flex min-h-24 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-(--border-hairline) bg-(--bg-surface) px-4 text-sm font-medium text-(--text-primary) hover:bg-(--bg-control-selected) disabled:opacity-60"
                    >
                      {uploadingImage ? (
                        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                      ) : (
                        <ImagePlus aria-hidden="true" className="size-4" />
                      )}
                      {uploadingImage ? "이미지 올리는 중…" : "이미지 추가"}
                    </button>
                    {postImages.length > 0 && (
                      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {postImages.map(({ url, alt }) => (
                          <li key={url} className="relative overflow-hidden rounded-xl bg-(--bg-surface)">
                            <img src={url} alt={alt} className="aspect-square w-full object-cover" />
                            <button
                              type="button"
                              aria-label={`${alt} 제거`}
                              disabled={saving !== null}
                              onClick={() => setPostImages((images) => images.filter((image) => image.url !== url))}
                              className="navigation-control absolute top-2 right-2 size-8 bg-(--bg-surface-elevated)"
                            >
                              <X aria-hidden="true" className="size-4" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="flex justify-end">{saveActions}</div>
                  </div>
                ) : sourceType === "text" ? (
                  <input
                    ref={titleInputRef}
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (error) setError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        goToStep(2);
                      }
                    }}
                    autoFocus
                    placeholder="여기에 글 제목을 입력하세요"
                    className="block h-12 w-full border-b border-zinc-200/80 bg-transparent pb-1 text-3xl font-bold tracking-tight text-zinc-900 placeholder:text-zinc-300 transition-colors focus:border-sky-500/60 focus:outline-none sm:text-4xl dark:border-white/[0.08] dark:text-zinc-50 dark:placeholder:text-zinc-700 dark:focus:border-sky-400/60"
                  />
                ) : (
                  <div className="prismatic-border prismatic-border-always flex h-12 items-center gap-2 rounded-full border border-transparent bg-white/90 p-1.5 pl-4 shadow-sm dark:bg-[#0c0e14]/90">
                    <input
                      ref={urlInputRef}
                      type="url"
                      value={sourceUrl}
                      onChange={(e) => handleUrlChange(e.target.value)}
                      onPaste={handleUrlPaste}
                      onKeyDown={handleUrlKeyDown}
                      autoFocus
                      placeholder={currentSourceOption.placeholder}
                      className="min-w-0 flex-1 bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500"
                    />
                    <button
                      type="button"
                      onClick={() => fetchMetadata(sourceUrl)}
                      disabled={fetchingMeta || !sourceUrl.trim()}
                      aria-label="메타데이터 불러오기"
                      title="메타데이터 불러오기"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white transition hover:bg-zinc-700 disabled:opacity-40 dark:bg-white/90 dark:text-zinc-950 dark:hover:bg-white"
                    >
                      {fetchingMeta ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ArrowRight className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                )}

                {!isImagePost && <motion.div
                  layout={prefersReducedMotion ? false : "position"}
                  transition={{ layout: { duration: 0.28, ease: [0.22, 1, 0.36, 1] } }}
                  className="relative z-10"
                >
                  <div className="flex items-center gap-3">
                    {sourceType !== "text" && (
                      <button
                        type="button"
                        aria-expanded={manualMetaOpen}
                        onClick={() => setManualMetaOpen((prev) => !prev)}
                        className="inline-flex h-10 items-center gap-2 text-xs leading-4 font-semibold whitespace-nowrap text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                      >
                        {manualMetaOpen ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                        <span>정보 업데이트</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => goToStep(2)}
                      className="ml-auto inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-transparent bg-zinc-900 px-5 text-xs leading-4 font-semibold whitespace-nowrap text-white transition hover:bg-zinc-800 dark:bg-white/[0.12] dark:text-zinc-50 dark:hover:bg-white/[0.18]"
                    >
                      <span>본문 쓰기</span>
                      <CornerDownLeft className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <AnimatePresence initial={false}>
                    {sourceType !== "text" && manualMetaOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{
                          duration: prefersReducedMotion ? 0 : 0.25,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="overflow-hidden"
                      >
                        <ManualMetaEditor
                          sourceType={sourceType}
                          sourceMeta={sourceMeta}
                          onUpdateField={updateMetaField}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>}

                {hasSourceMeta && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="border-l-2 border-sky-400/50 py-1 pl-4"
                  >
                    <SourceCard
                      sourceType={sourceType}
                      sourceUrl={sourceUrl}
                      sourceMeta={sourceMeta as SourceMeta}
                    />
                  </motion.div>
                )}
              </div>
            </motion.section>
          )}

          {step === 2 && (
            <motion.section
              key="editor-step-2"
              custom={direction}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-1 flex-col"
            >
              <div className="flex w-full flex-1 flex-col gap-6">
                {/* Borderless Document Header */}
                <div className="space-y-4">
                  <div className="flex justify-end">
                    <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
                      {content.length}자
                    </span>
                  </div>

                  {sourceType !== "text" ? (
                    hasSourceMeta && (
                      <div className="border-b border-zinc-200/70 pb-5 dark:border-white/[0.07]">
                        <SourceCard
                          sourceType={sourceType}
                          sourceUrl={sourceUrl}
                          sourceMeta={sourceMeta as SourceMeta}
                        />
                      </div>
                    )
                  ) : !untitledEpisode && (
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="제목을 입력하세요"
                      className="w-full bg-transparent text-2xl font-bold tracking-tight text-zinc-900 placeholder:text-zinc-300 focus:outline-none sm:text-3xl dark:text-zinc-50 dark:placeholder:text-zinc-700"
                    />
                  )}
                </div>

                {/* Minimal Inline Markdown Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-y border-zinc-200/70 py-2 dark:border-white/[0.07]">
                  <div className="flex flex-wrap items-center gap-0.5">
                    {TOOLBAR_ITEMS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.label}
                          type="button"
                          title={item.label}
                          aria-label={item.label}
                          onClick={() =>
                            insertAtCursor(
                              item.before,
                              item.after,
                              item.placeholder
                            )
                          }
                          className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
                        >
                          <Icon className="h-4 w-4" />
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      title="이미지 업로드"
                      aria-label="이미지 업로드"
                      disabled={uploadingImage}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-200/60 hover:text-zinc-900 disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
                    >
                      {uploadingImage ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ImagePlus className="h-4 w-4" />
                      )}
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void uploadImageFile(f);
                        e.target.value = "";
                      }}
                    />
                  </div>

                  <div className="inline-flex rounded-full border border-zinc-200/80 bg-zinc-100/80 p-0.5 text-xs dark:border-white/[0.08] dark:bg-white/[0.04]">
                    {VIEW_TABS.map((tab) => {
                      const active = editorTab === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setEditorTab(tab.key)}
                          className={cn(
                            "relative rounded-full px-3 py-1 font-medium transition-colors",
                            active
                              ? "text-zinc-900 dark:text-zinc-50"
                              : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                          )}
                        >
                          {active && (
                            <motion.span
                              layoutId="editor-view-tab"
                              transition={
                                prefersReducedMotion
                                  ? { duration: 0 }
                                  : { type: "spring", stiffness: 420, damping: 32 }
                              }
                              className="absolute inset-0 rounded-full bg-white shadow-sm dark:bg-white/[0.14]"
                            />
                          )}
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Borderless Markdown / Split / Preview Stage */}
                <div
                  className={cn(
                    "grid min-h-[340px] flex-1",
                    editorTab === "split"
                      ? "gap-6 lg:grid-cols-2 lg:gap-0 lg:divide-x lg:divide-zinc-200/70 dark:lg:divide-white/[0.08]"
                      : "grid-cols-1"
                  )}
                >
                  {editorTab !== "preview" && (
                    <textarea
                      ref={textareaRef}
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      onPaste={handleEditorPaste}
                      onDrop={handleEditorDrop}
                      rows={17}
                      placeholder="마크다운으로 생각을 기록하세요. 이미지는 드래그하거나 붙여넣을 수 있습니다."
                      className={cn(
                        "min-h-[340px] w-full resize-none bg-transparent text-[15px] leading-[1.85] text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-600",
                        editorTab === "split" && "lg:pr-6"
                      )}
                    />
                  )}

                  {editorTab !== "write" && (
                    <div
                      className={cn(
                        "min-h-[340px]",
                        editorTab === "split" && "lg:pl-6"
                      )}
                    >
                      {content.trim() ? (
                        <MarkdownRenderer content={content} />
                      ) : (
                        <div className="flex h-full min-h-[260px] items-center justify-center text-xs text-zinc-400 dark:text-zinc-600">
                          <Eye className="mr-1.5 h-3.5 w-3.5" />
                          미리보기할 본문이 없습니다.
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Inline Tag Bar */}
                <div className="flex flex-wrap items-center gap-2 border-t border-zinc-200/70 pt-4 dark:border-white/[0.07]">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full border border-sky-500/25 bg-sky-500/10 px-2.5 py-0.5 font-mono text-xs text-sky-700 dark:text-sky-300"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() =>
                          setTags((prev) => prev.filter((item) => item !== tag))
                        }
                        aria-label={`${tag} 태그 삭제`}
                        className="opacity-70 transition hover:opacity-100"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                    onBlur={() => addTag(tagInput)}
                    placeholder="#태그 추가..."
                    className="min-w-[140px] flex-1 bg-transparent py-1 font-mono text-xs text-zinc-700 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-200 dark:placeholder:text-zinc-600"
                  />
                </div>

                {/* Minimal Footer Controls */}
                <div className={cn("flex flex-wrap items-center gap-3 pt-2", textOnlyEpisode ? "justify-end" : "justify-between")}>
                  {!textOnlyEpisode && <button
                    type="button"
                    onClick={() => goToStep(1)}
                    className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>이전</span>
                  </button>}

                  {saveActions}
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
