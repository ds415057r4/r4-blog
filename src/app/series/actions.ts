"use server";

import { revalidatePath } from "next/cache";
import { isSeriesUuid, SERIES_DESCRIPTION_LIMIT, SERIES_TITLE_LIMIT, type SeriesInput } from "@/lib/series/model";
import { listOwnerSeriesPosts } from "@/lib/series/queries";
import { createServerSupabaseClient, getSessionUser } from "@/lib/supabase/server";

const OWNER_REQUIRED = "시리즈를 관리하려면 소유자 계정으로 2단계 인증을 완료해 주세요.";

export async function findSeriesPosts(search: string, offset: number) {
  const { user, isOwner } = await getSessionUser();
  if (!user || !isOwner) return { error: OWNER_REQUIRED } as const;
  if (typeof search !== "string" || !Number.isSafeInteger(offset) || offset < 0) {
    return { error: "검색 조건을 확인해 주세요." } as const;
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { error: "글을 불러올 수 없습니다." } as const;

  try {
    return await listOwnerSeriesPosts(supabase, user.id, search, offset);
  } catch {
    return { error: "글을 불러오지 못했습니다. 다시 시도해 주세요." } as const;
  }
}

export async function saveSeries(input: SeriesInput) {
  const { isOwner } = await getSessionUser();
  if (!isOwner) return { error: OWNER_REQUIRED } as const;
  if (
    !input || typeof input.title !== "string" || typeof input.description !== "string" ||
    !isSeriesUuid(input.rootPostId) ||
    !Array.isArray(input.postIds) || !input.postIds.every(isSeriesUuid) ||
    input.postIds.includes(input.rootPostId) ||
    new Set(input.postIds).size !== input.postIds.length ||
    (input.id !== null && (!isSeriesUuid(input.id) || !Number.isSafeInteger(input.version) || !input.version || input.version < 1))
  ) {
    return { error: "시리즈와 회차 정보를 확인해 주세요." } as const;
  }

  const title = input.title.trim();
  const description = input.description.trim();
  if (!title || title.length > SERIES_TITLE_LIMIT || description.length > SERIES_DESCRIPTION_LIMIT) {
    return { error: "시리즈 제목과 소개의 길이를 확인해 주세요." } as const;
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { error: "시리즈를 저장할 수 없습니다." } as const;

  const { data, error } = await supabase.rpc("save_series", {
    p_series_id: input.id,
    p_expected_version: input.version,
    p_title: title,
    p_description: description,
    p_root_post_id: input.rootPostId,
    p_post_ids: input.postIds,
  });

  if (error?.code === "40001") {
    return { error: "다른 요청에서 이미 시리즈가 변경됐습니다. 편집 화면을 다시 열어 주세요." } as const;
  }
  if (error?.code === "22023" || error?.code === "23503") {
    return { error: "선택한 글을 다시 확인해 주세요. 삭제됐거나 포함할 수 없는 글이 있습니다." } as const;
  }
  if (error || !isSeriesUuid(data)) {
    return { error: "시리즈를 저장하지 못했습니다. 다시 시도해 주세요." } as const;
  }

  revalidatePath("/series");
  revalidatePath(`/series/${data}`);
  return { id: data } as const;
}
