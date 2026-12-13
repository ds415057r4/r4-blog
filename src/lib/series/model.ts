import type { SeriesEpisodeFormat } from "@/types/post";

export const SERIES_TITLE_LIMIT = 120;
export const SERIES_DESCRIPTION_LIMIT = 1200;
export const SERIES_POSTS_PAGE_SIZE = 20;

export interface SeriesPost {
  id: string;
  title: string;
  status: "draft" | "published";
}

export interface SeriesSummary {
  id: string;
  title: string;
  description: string;
  root: SeriesPost | null;
  episodeCount: number;
}

export interface SeriesDetail extends Omit<SeriesSummary, "episodeCount"> {
  version: number;
  posts: Array<SeriesPost & { format: SeriesEpisodeFormat }>;
}

export type SeriesNavigation = Pick<SeriesDetail, "id" | "title" | "posts"> & {
  root: SeriesPost;
};

export interface SeriesInput {
  id: string | null;
  version: number | null;
  title: string;
  description: string;
  rootPostId: string;
  postIds: string[];
}

export function isSeriesUuid(value: unknown): value is string {
  return typeof value === "string" && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(value);
}
export function isSeriesEpisodeFormat(value: unknown): value is SeriesEpisodeFormat {
  return value === "short" || value === "long";
}
