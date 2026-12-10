import type { Post } from "@/types/post";

export const DEMO_POSTS: Post[] = [
  {
    id: "demo-long-architecture",
    author_id: "demo-owner",
    title: "왜 자기소개 페이지 대신 멀티소스 타임라인 블로그를 만들었는가",
    slug: "why-multisource-timeline-blog",
    source_type: "text",
    source_url: null,
    source_meta: {},
    display_mode: "long",
    tags: ["blog", "architecture", "ux"],
    status: "published",
    published_at: "2026-12-10T11:30:00Z",
    created_at: "2026-12-10T11:30:00Z",
    updated_at: "2026-12-10T11:30:00Z",
    content: `## 1. 소개가 아니라 기록이 먼저 보이는 첫 화면

개발자 블로그를 열면 가장 먼저 거대한 "About Me" 배너와 기술 스택 나열이 나오는 경우가 많습니다. 하지만 실제로 우리가 다시 찾게 되는 블로그는 작성자가 최근 무엇을 보고, 무엇에 감탄했고, 어떤 고민을 통과했는지가 **시간의 흐름**대로 놓여 있는 곳입니다.

그래서 \`kdh-blog\`는 첫 화면에서 자기소개 대신 곧바로 세로 타임라인이 시작되도록 설계했습니다.

## 2. 짧은 생각과 긴 글의 공존

모든 메모를 서론·본론·결론이 갖춰진 장문으로 쓰려고 하면 기록의 문턱이 너무 높아집니다. 반대로 긴 글의 본문이 메인 피드에 전부 펼쳐지면 타임라인이 금방 무거워집니다.

- **짧은 글 (\`short\`):** 트윗 하나, 영상 하나를 본 직후의 3~4줄 인상을 타임라인에서 바로 읽히게 둡니다.
- **장문 (\`long\`):** 제대로 정리한 글은 메인에서 본문을 완전히 감추고, \`상세보기 →\`를 눌러 들어온 독자에게만 쾌적한 읽기 경험을 제공합니다.

\`\`\`ts
// 타임라인 렌더링 분기 핵심 규칙
if (post.display_mode === "long") {
  return <LongPostSummaryCard post={post} />;
}
return <ShortPostInlineCard post={post} />;
\`\`\`

## 3. 출처 메타데이터 스냅샷의 중요성

외부 링크(YouTube, Twitter/X, GitHub)는 시간이 지나면 제목이 바뀌거나 계정이 비공개로 전환될 수 있습니다. 글을 저장하는 시점에 \`source_meta\` JSONB 컬럼에 스냅샷을 함께 보관해 두면, 몇 년이 지나도 당시 내가 어떤 맥락에 반응했는지 잃어버리지 않습니다.
`,
  },
  {
    id: "demo-short-youtube",
    author_id: "demo-owner",
    title: null,
    slug: "youtube-material-expressive",
    source_type: "youtube",
    source_url: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
    source_meta: {
      videoId: "M7lc1UVf-VE",
      title: "YouTube Developers Live: Embedded Player & Smooth Transitions",
      channelName: "Google for Developers",
      thumbnailUrl: "https://i.ytimg.com/vi/M7lc1UVf-VE/hqdefault.jpg",
    },
    display_mode: "short",
    tags: ["motion", "frontend"],
    status: "published",
    published_at: "2026-12-09T14:20:00Z",
    created_at: "2026-12-09T14:20:00Z",
    updated_at: "2026-12-09T14:20:00Z",
    content: `타임라인에 YouTube iframe을 10개씩 한꺼번에 마운트하면 초기 로딩 속도가 급격히 무거워집니다.

평소에는 심볼 + 영상 제목만 정갈하게 두고, 사용자가 펼치기를 눌렀을 때만 플레이어를 마운트하는 방식이 UX와 성능 양쪽에서 훨씬 깔끔합니다.`,
  },
  {
    id: "demo-short-twitter",
    author_id: "demo-owner",
    title: null,
    slug: "twitter-dark-glass-craft",
    source_type: "twitter",
    source_url: "https://x.com/enbraining/status/1860000000000000000",
    source_meta: {
      tweetId: "1860000000000000000",
      authorName: "KDH Design Notes",
      authorHandle: "kdh_notes",
      authorAvatarUrl: "",
      tweetText:
        "좋은 다크 모드 UI는 면 전체를 색으로 채우지 않는다. 딥 옵시디언 바탕 위에 1px 헤어라인 보더와 아주 절제된 프리즘 스펙트럼 포인트만 포커스 상태에 켜준다.",
      createdAt: "2026-12-08T09:15:00Z",
    },
    display_mode: "short",
    tags: ["design", "dark-mode"],
    status: "published",
    published_at: "2026-12-08T10:00:00Z",
    created_at: "2026-12-08T10:00:00Z",
    updated_at: "2026-12-08T10:00:00Z",
    content: `트윗 아카이빙에서 가장 중요한 건 작성자의 얼굴(아바타)과 원문이 문맥 그대로 남아있는 것. 프로필 이미지 URL이 깨지더라도 이니셜 아바타로 깔끔하게 폴백되도록 처리해 두었다.`,
  },
  {
    id: "demo-long-github-repo",
    author_id: "demo-owner",
    title: "Next.js App Router + Supabase SSR 실전 패턴 정리",
    slug: "nextjs-supabase-ssr-patterns",
    source_type: "github",
    source_url: "https://github.com/vercel/next.js",
    source_meta: {
      kind: "repo",
      owner: "vercel",
      repo: "next.js",
      title: "vercel/next.js",
      description: "The React Framework for the Web",
      language: "TypeScript",
      stars: 132000,
      state: null,
      number: null,
      avatarUrl: "https://avatars.githubusercontent.com/u/14985020?v=4",
    },
    display_mode: "long",
    tags: ["nextjs", "supabase"],
    status: "published",
    published_at: "2026-12-06T16:45:00Z",
    created_at: "2026-12-06T16:45:00Z",
    updated_at: "2026-12-06T16:45:00Z",
    content: `## 1. Next.js 16에서의 \`proxy.ts\` 전환

Next.js 16부터는 기존의 \`middleware.ts\` 대신 네트워크 경계 역할을 명확히 하는 \`proxy.ts\` 파일 규약을 사용합니다. Supabase \`@supabase/ssr\`를 연동할 때도 동일하게 요청 쿠키를 동기화하고 \`supabase.auth.getUser()\`로 세션을 갱신합니다.

## 2. 단일 소유자(1인 블로그) RLS 전략

1인 운영 블로그라도 클라이언트나 API 엔드포인트를 우회해 직접 Supabase REST 엔드포인트로 요청이 들어올 수 있습니다. 따라서 다음 두 겹의 방어선을 둡니다:

1. **Next.js 서버 레이어:** \`/write\`, \`/edit/[id]\`, \`POST /api/metadata\`, \`POST/PATCH/DELETE /api/posts\`에서 세션 및 \`OWNER_EMAIL\` 확인
2. **Postgres RLS 정책:** \`status = 'published'\`만 전체 공개하고, \`draft\` 조회와 모든 쓰기 작업은 \`auth.uid() = author_id\`로 제한

\`\`\`sql
create policy "Owner can read own drafts"
  on public.posts
  for select
  to authenticated
  using (auth.uid() = author_id);
\`\`\`

## 3. PDF 및 Markdown 내보내기 설계

웹 에디터에서 작성한 글은 플랫폼에 갇히지 않아야 합니다. 작성자 본인은 상세 페이지에서 언제든 YAML Frontmatter가 포함된 \`.md\` 원본 파일을 내려받거나, 다크 테마 화면 그대로를 순백 문서형 PDF로 출력할 수 있습니다.
`,
  },
  {
    id: "demo-short-github-pr",
    author_id: "demo-owner",
    title: null,
    slug: "github-pr-state-badge",
    source_type: "github",
    source_url: "https://github.com/tailwindlabs/tailwindcss/pull/15000",
    source_meta: {
      kind: "pr",
      owner: "tailwindlabs",
      repo: "tailwindcss",
      title: "feat: support zero-config CSS-first theme variables",
      description:
        "Tailwind v4에서 tailwind.config.js 없이 @theme 지시문만으로 디자인 토큰을 선언하는 구조 개선 PR 노트.",
      language: "CSS",
      stars: 87400,
      state: "merged",
      number: 15000,
    },
    display_mode: "short",
    tags: ["tailwind", "css"],
    status: "published",
    published_at: "2026-12-04T08:10:00Z",
    created_at: "2026-12-04T08:10:00Z",
    updated_at: "2026-12-04T08:10:00Z",
    content: `GitHub URL은 단순 레포뿐만 아니라 /issues/번호, /pull/번호까지 파싱해 Open / Closed / Merged 상태 배지로 타임라인에 남겨두면 나중에 기술 히스토리를 되짚기 훨씬 편하다.`,
  },
];
