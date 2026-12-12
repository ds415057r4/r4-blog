"use client";

import { ArrowDown, ArrowUp, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { findSeriesPosts, saveSeries } from "@/app/series/actions";
import {
  SERIES_DESCRIPTION_LIMIT, SERIES_TITLE_LIMIT, type SeriesDetail, type SeriesPost,
} from "@/lib/series/model";
import { SERIES_ACTION_CLASS, SERIES_FIELD_CLASS, SERIES_ICON_ACTION_CLASS } from "./styles";

interface SeriesEditorProps {
  series?: SeriesDetail;
  initialCandidates: Awaited<ReturnType<typeof findSeriesPosts>>;
}

export function SeriesEditor({ series, initialCandidates }: SeriesEditorProps) {
  const router = useRouter();
  const [title, setTitle] = useState(series?.title ?? "");
  const [description, setDescription] = useState(series?.description ?? "");
  const [root, setRoot] = useState<SeriesPost | null>(series?.root ?? null);
  const [selectingRoot, setSelectingRoot] = useState(!series?.root);
  const [posts, setPosts] = useState<SeriesPost[]>(series?.posts ?? []);
  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [candidates, setCandidates] = useState("posts" in initialCandidates ? initialCandidates.posts : []);
  const [nextOffset, setNextOffset] = useState("posts" in initialCandidates ? initialCandidates.nextOffset : null);
  const [searchError, setSearchError] = useState("error" in initialCandidates ? initialCandidates.error : "");
  const [saveError, setSaveError] = useState("");
  const [searching, startSearch] = useTransition();
  const [saving, startSave] = useTransition();
  const selectedIds = new Set(posts.map((post) => post.id));
  const backPath = series ? `/series/${series.id}` : "/series";

  const loadCandidates = (query: string, offset: number) => {
    if (searching) return;
    setSearchError("");
    startSearch(async () => {
      try {
        const result = await findSeriesPosts(query, offset);
        if ("error" in result) {
          setSearchError(result.error ?? "글을 불러오지 못했습니다.");
          return;
        }

        if (offset === 0) {
          setCandidates(result.posts);
        } else {
          setCandidates((current) => {
            const seen = new Set(current.map((post) => post.id));
            return [...current, ...result.posts.filter((post) => !seen.has(post.id))];
          });
        }
        setActiveSearch(query);
        setNextOffset(result.nextOffset);
      } catch {
        setSearchError("글을 불러오지 못했습니다. 다시 시도해 주세요.");
      }
    });
  };

  const movePost = (postId: string, direction: -1 | 1) => {
    setPosts((current) => {
      const index = current.findIndex((post) => post.id === postId);
      const target = index + direction;
      if (index === -1 || target < 0 || target >= current.length) return current;
      const reordered = [...current];
      [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
      return reordered;
    });
  };

  const addPost = (post: SeriesPost) => {
    setPosts((current) => current.some((selected) => selected.id === post.id) ? current : [...current, post]);
  };

  const selectRoot = (post: SeriesPost) => {
    setRoot(post);
    setPosts((current) => current.filter((entry) => entry.id !== post.id));
    setSelectingRoot(false);
  };

  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    if (!root) {
      setSaveError("기준 글을 선택해 주세요.");
      return;
    }
    setSaveError("");
    startSave(async () => {
      try {
        const result = await saveSeries({
          id: series?.id ?? null,
          version: series?.version ?? null,
          title,
          description,
          rootPostId: root.id,
          postIds: posts.map((post) => post.id),
        });
        if ("error" in result) {
          setSaveError(result.error ?? "시리즈를 저장하지 못했습니다.");
          return;
        }
        router.push(`/series/${result.id}`);
      } catch {
        setSaveError("시리즈를 저장하지 못했습니다. 다시 시도해 주세요.");
      }
    });
  };

  return (
    <section className="mx-auto max-w-3xl space-y-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-(--text-primary)">
          {series ? "시리즈 편집" : "시리즈 만들기"}
        </h1>
        <div className="flex items-center gap-2">
          <Link href={backPath} className={SERIES_ACTION_CLASS}>취소</Link>
          <button form="series-details" type="submit" disabled={saving || !root || !title.trim()} className={SERIES_ACTION_CLASS}>
            {saving ? "저장 중…" : "저장"}
          </button>
        </div>
      </div>

      {saveError && <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{saveError}</p>}

      <form id="series-details" onSubmit={handleSave} className="glass-card glass-card-static space-y-4 rounded-3xl p-5 sm:p-6">
        <label className="block space-y-2 text-sm font-medium text-(--text-primary)">
          <span>시리즈 제목</span>
          <input required maxLength={SERIES_TITLE_LIMIT} value={title} disabled={saving}
            onChange={(event) => setTitle(event.target.value)} className={SERIES_FIELD_CLASS} />
        </label>
        <label className="block space-y-2 text-sm font-medium text-(--text-primary)">
          <span>소개</span>
          <textarea rows={3} maxLength={SERIES_DESCRIPTION_LIMIT} value={description} disabled={saving}
            onChange={(event) => setDescription(event.target.value)} className={SERIES_FIELD_CLASS} />
        </label>
      </form>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="glass-card glass-card-static min-w-0 space-y-3 rounded-3xl p-5">
          <div className="space-y-2 border-b border-(--border-hairline) pb-3">
            <h2 className="font-semibold text-(--text-primary)">기준 글</h2>
            <p className="wrap-break-word text-sm text-(--text-secondary)">
              {root?.title ?? "글 목록에서 기준 글을 선택해 주세요."}
            </p>
            {root?.status === "draft" && (
              <p className="text-xs text-(--text-muted)">기준 글을 발행하면 시리즈가 공개됩니다.</p>
            )}
          </div>
          <h2 className="font-semibold text-(--text-primary)">하위 글 순서</h2>
          {posts.length === 0 ? (
            <p className="text-sm text-(--text-secondary)">추가한 글이 여기에 표시됩니다.</p>
          ) : (
            <ol className="divide-y divide-(--border-hairline)">
              {posts.map((post, index) => (
                <li key={post.id} className="flex items-center gap-2 py-3">
                  <span className="shrink-0 font-mono text-xs text-(--text-secondary)">{index + 1}화</span>
                  <div className="min-w-0 flex-1">
                    <p className="wrap-break-word text-sm text-(--text-primary)">{post.title}</p>
                    {post.status === "draft" && <span className="text-xs text-amber-700 dark:text-amber-300">임시저장</span>}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button type="button" aria-label={`${post.title} 위로 옮기기`} className={SERIES_ICON_ACTION_CLASS}
                      disabled={saving || index === 0} onClick={() => movePost(post.id, -1)}>
                      <ArrowUp aria-hidden="true" className="size-4" />
                    </button>
                    <button type="button" aria-label={`${post.title} 아래로 옮기기`} className={SERIES_ICON_ACTION_CLASS}
                      disabled={saving || index === posts.length - 1} onClick={() => movePost(post.id, 1)}>
                      <ArrowDown aria-hidden="true" className="size-4" />
                    </button>
                    <button type="button" aria-label={`${post.title} 시리즈에서 빼기`} className={SERIES_ICON_ACTION_CLASS}
                      disabled={saving} onClick={() => setPosts((current) => current.filter((entry) => entry.id !== post.id))}>
                      <X aria-hidden="true" className="size-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="glass-card glass-card-static min-w-0 space-y-3 rounded-3xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-(--text-primary)">{selectingRoot ? "기준 글 선택" : "하위 글 추가"}</h2>
            {root && (
              <button type="button" disabled={saving} onClick={() => setSelectingRoot(!selectingRoot)} className={SERIES_ACTION_CLASS}>
                {selectingRoot ? "기준 글 변경 취소" : "기준 글 변경"}
              </button>
            )}
          </div>
          <form className="flex gap-2" onSubmit={(event) => {
            event.preventDefault();
            loadCandidates(searchInput, 0);
          }}>
            <input type="search" aria-label="시리즈에 사용할 글 검색" placeholder="글 제목 또는 출처 검색"
              value={searchInput} onChange={(event) => setSearchInput(event.target.value)}
              className={`min-w-0 ${SERIES_FIELD_CLASS}`} />
            <button type="submit" aria-label="검색" disabled={searching} className={SERIES_ACTION_CLASS}>
              <Search aria-hidden="true" className="size-4" />
            </button>
          </form>
          {searchError && <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{searchError}</p>}
          {searching && <p role="status" className="text-sm text-(--text-secondary)">글을 찾는 중…</p>}
          {!searchError && !searching && candidates.length === 0 && (
            <p className="text-sm text-(--text-secondary)">조건에 맞는 글이 없습니다.</p>
          )}
          <ul className="divide-y divide-(--border-hairline)" aria-busy={searching}>
            {candidates.map((post) => {
              const isRoot = root?.id === post.id;
              const isSelected = selectedIds.has(post.id);
              const buttonLabel = isRoot ? "기준 글" : selectingRoot ? "선택" : isSelected ? "추가됨" : "추가";
              return (
                <li key={post.id} className="flex items-center gap-2 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="wrap-break-word text-sm text-(--text-primary)">{post.title}</p>
                    {post.status === "draft" && <span className="text-xs text-amber-700 dark:text-amber-300">임시저장</span>}
                  </div>
                  <button type="button" onClick={() => selectingRoot ? selectRoot(post) : addPost(post)}
                    aria-label={`${post.title} ${buttonLabel}`}
                    disabled={saving || isRoot || (!selectingRoot && isSelected)} className={SERIES_ACTION_CLASS}>
                    {buttonLabel === "추가" && <Plus aria-hidden="true" className="size-4" />}
                    {buttonLabel}
                  </button>
                </li>
              );
            })}
          </ul>
          {nextOffset !== null && (
            <button type="button" disabled={searching} onClick={() => loadCandidates(activeSearch, nextOffset)}
              className={SERIES_ACTION_CLASS}>
              글 더 불러오기
            </button>
          )}
        </section>
      </div>
    </section>
  );
}
