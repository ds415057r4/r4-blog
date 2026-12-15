import { describe, expect, it } from "vitest";
import type { SeriesDetail } from "@/lib/series/model";
import { SITE_DESCRIPTION } from "@/lib/site";
import type { Post } from "@/types/post";
import {
  buildPageMetadata,
  buildPostMetadata,
  buildSeriesMetadata,
  getPostDescription,
  getPostPreviewImage,
  truncateGraphemes,
} from "./seo";

function makePost(overrides: Partial<Post> = {}): Post {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    author_id: "00000000-0000-4000-8000-000000000001",
    title: "테스트 제목",
    slug: "test-post",
    content: "",
    source_type: "text",
    source_url: null,
    source_meta: {},
    tags: ["nextjs", "seo"],
    status: "published",
    published_at: "2026-12-10T10:00:00Z",
    created_at: "2026-12-10T09:00:00Z",
    updated_at: "2026-12-11T08:00:00Z",
    ...overrides,
  };
}

describe("SEO helpers", () => {
  it("truncates text on grapheme boundaries and collapses whitespace", () => {
    expect(truncateGraphemes("  첫째   줄\n\n둘째 줄  ", 30)).toBe("첫째 줄 둘째 줄");
    const prefix = "가".repeat(4) + "👩🏽‍💻";
    expect(truncateGraphemes(prefix, 5)).toBe(prefix);
    expect(truncateGraphemes(prefix + "끝", 5)).toBe(`${prefix}…`);
  });

  it("extracts descriptions across all source types with clean fallbacks", () => {
    expect(
      getPostDescription(
        makePost({
          source_type: "text",
          content: "# 소제목\n\n**굵은** 본문과 [링크](https://example.com) 텍스트입니다.",
        })
      )
    ).toBe("소제목 굵은 본문과 링크 텍스트입니다.");

    expect(
      getPostDescription(
        makePost({
          source_type: "image",
          content:
            "![첫 번째 풍경](/api/post-images/00000000-0000-4000-8000-000000000001/a.png)\n\n![두 번째 풍경](/api/post-images/00000000-0000-4000-8000-000000000001/b.png)",
        })
      )
    ).toBe("첫 번째 풍경 · 두 번째 풍경");

    expect(
      getPostDescription(
        makePost({
          source_type: "image",
          content: "![](/api/post-images/00000000-0000-4000-8000-000000000001/a.png)",
        })
      )
    ).toBe("1장의 이미지가 담긴 게시물입니다.");

    expect(
      getPostDescription(
        makePost({
          source_type: "youtube",
          source_meta: { videoId: "abc", title: "영상 제목", channelName: "채널" },
        })
      )
    ).toBe("채널 — 영상 제목");

    expect(
      getPostDescription(
        makePost({
          source_type: "twitter",
          source_meta: {
            tweetId: "123",
            authorName: "Alice",
            authorHandle: "alice",
            tweetText: "트윗 본문 요약",
          },
        })
      )
    ).toBe("트윗 본문 요약");

    expect(
      getPostDescription(
        makePost({
          source_type: "github",
          source_meta: {
            kind: "repo",
            owner: "vercel",
            repo: "next.js",
            title: "vercel/next.js",
            description: "The React Framework",
          },
        })
      )
    ).toBe("The React Framework");

    expect(getPostDescription(makePost({ source_type: "text", content: "   " }))).toBe(
      SITE_DESCRIPTION
    );
  });

  it("extracts preview images by source type and markdown body", () => {
    const siteUrl = "https://blog.example.com";
    const owner = "00000000-0000-4000-8000-000000000001";

    expect(
      getPostPreviewImage(
        makePost({
          source_type: "image",
          content: `![산책](/api/post-images/${owner}/walk.webp)`,
        }),
        siteUrl
      )
    ).toEqual({
      url: `https://blog.example.com/api/post-images/${owner}/walk.webp`,
      alt: "산책",
    });

    expect(
      getPostPreviewImage(
        makePost({
          source_type: "youtube",
          source_meta: {
            videoId: "abc",
            title: "영상",
            thumbnailUrl: "https://i.ytimg.com/vi/abc/hqdefault.jpg",
          },
        }),
        siteUrl
      )
    ).toEqual({
      url: "https://i.ytimg.com/vi/abc/hqdefault.jpg",
      alt: "영상",
    });

    expect(
      getPostPreviewImage(
        makePost({
          source_type: "twitter",
          source_meta: {
            tweetId: "1",
            authorName: "Bob",
            authorHandle: "bob",
            tweetText: "hello",
            mediaUrls: ["https://pbs.twimg.com/media/photo.jpg"],
          },
        }),
        siteUrl
      )
    ).toEqual({
      url: "https://pbs.twimg.com/media/photo.jpg",
      alt: "테스트 제목",
    });

    expect(
      getPostPreviewImage(
        makePost({
          source_type: "text",
          content: `문단 설명\n\n![다이어그램](/api/post-images/${owner}/diagram.png)`,
        }),
        siteUrl
      )
    ).toEqual({
      url: `https://blog.example.com/api/post-images/${owner}/diagram.png`,
      alt: "다이어그램",
    });

    expect(
      getPostPreviewImage(makePost({ source_type: "text", content: "이미지 없음" }), siteUrl)
    ).toBeNull();
  });

  it("builds article metadata and preserves RSS alternates while hiding drafts", () => {
    const published = makePost({
      source_type: "youtube",
      source_meta: {
        videoId: "abc",
        title: "영상",
        thumbnailUrl: "https://i.ytimg.com/vi/abc/hqdefault.jpg",
      },
      content: "시청 메모",
    });

    const meta = buildPostMetadata(published, "kdh-blog", "https://blog.example.com");
    expect(meta.alternates).toEqual({
      canonical: `/posts/${published.id}`,
      types: {
        "application/rss+xml": [{ url: "/rss.xml", title: "kdh-blog RSS Feed" }],
      },
    });
    expect(meta.openGraph).toMatchObject({
      type: "article",
      locale: "ko_KR",
      siteName: "kdh-blog",
      url: `/posts/${published.id}`,
      publishedTime: published.published_at,
      modifiedTime: published.updated_at,
      tags: ["nextjs", "seo"],
    });
    expect(meta.twitter).toMatchObject({
      card: "summary_large_image",
      images: ["https://i.ytimg.com/vi/abc/hqdefault.jpg"],
    });

    const draftMeta = buildPostMetadata(
      makePost({ status: "draft", title: "초안" }),
      "kdh-blog",
      "https://blog.example.com"
    );
    expect(draftMeta).toEqual({
      title: "초안",
      robots: { index: false, follow: false },
    });
  });

  it("builds series and static page metadata with RSS auto-discovery", () => {
    const pageMeta = buildPageMetadata({
      title: "소개",
      description: "소개 설명",
      canonicalPath: "/about",
      siteTitle: "kdh-blog",
    });
    expect(pageMeta.alternates?.types).toEqual({
      "application/rss+xml": [{ url: "/rss.xml", title: "kdh-blog RSS Feed" }],
    });
    expect(pageMeta.alternates?.canonical).toBe("/about");

    const publicSeries: SeriesDetail = {
      id: "22222222-2222-4222-8222-222222222222",
      title: "설계 노트",
      description: "",
      version: 1,
      root: { id: "root-1", title: "아키텍처", status: "published" },
      posts: [
        { id: "ep-1", title: "1화", status: "published", format: "long" },
      ],
    };
    const seriesMeta = buildSeriesMetadata(publicSeries, "kdh-blog");
    expect(seriesMeta.description).toBe("아키텍처 중심의 시리즈 · 총 1편");
    expect(seriesMeta.alternates?.canonical).toBe(`/series/${publicSeries.id}`);

    const privateSeries: SeriesDetail = {
      ...publicSeries,
      root: { id: "root-1", title: "비공개 기준 글", status: "draft" },
    };
    expect(buildSeriesMetadata(privateSeries, "kdh-blog")).toEqual({
      title: "설계 노트",
      robots: { index: false, follow: false },
    });
  });
});
