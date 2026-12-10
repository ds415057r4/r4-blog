# Product Requirements Document (PRD): kdh-blog

- **문서 버전:** v1.0
- **작성일:** 2026-12-10
- **프로젝트명:** `kdh-blog` (가칭, 환경변수/설정을 통해 변경 가능)

---

## 1. 문서 개요 & 확정된 의도 (Statement of Intent)

### 1.1 목표 (Outcome)
자기소개나 포트폴리오 중심의 정형화된 블로그 대신, 다양한 출처(일반 글 · YouTube · Twitter/X · GitHub)에 대한 짧은 단상과 깊이 있는 장문의 글을 **시간순 세로 타임라인** 형태로 기록하고 열람할 수 있는 **1인 멀티소스 타임라인 블로그**를 구축한다.

### 1.2 대상 사용자 (User)
- **작성자 본인 (1인 관리자):** Supabase Auth로 로그인하여 웹 에디터에서 글을 작성·수정·삭제하고, 작성한 글을 PDF 또는 `.md` 파일로 백업·내보내기한다.
- **방문자 (독자):** 별도 로그인 없이 공개된 타임라인과 각 글의 상세 페이지를 자유롭게 탐색하고 읽는다.

### 1.3 핵심 성공 기준 (Success Criteria)
1. **타임라인 우선 진입:** 메인 페이지(`/`) 접속 시 자기소개 배너 없이 즉시 깔끔한 세로 타임라인 피드가 노출된다.
2. **멀티소스 URL 자동 카드화:** YouTube / Twitter(X) / GitHub URL을 붙여넣으면 서버에서 메타데이터를 자동 추출하여 각 출처에 맞는 카드 UI로 렌더링한다.
3. **길이별 차등 노출:** 짧은 글(`short`)은 메인 타임라인에서 바로 읽히고, 장문(`long`, 제대로 쓴 글)은 메인에서 본문이 완전히 숨겨진 채 상세보기 클릭 시 상세 페이지(`/posts/[id]`)에서 전문이 열린다.
4. **웹 기반 집필 및 내보내기:** 본인은 웹 에디터에서 마크다운으로 글을 작성/수정/삭제할 수 있으며, 작성한 글을 깔끔한 **PDF 저장** 및 **`.md` 파일 내보내기**로 소장할 수 있다.

### 1.4 기술 및 운영 제약 (Constraints)
- **기술 스택:** Next.js (App Router) + TypeScript + Tailwind CSS + Supabase (Postgres, Auth, Storage)
- **운영 방식:** 1인 운영 블로그 (단일 소유자 인증, 방문자용 소셜/커뮤니티 기능 배제)

### 1.5 v1 제외 범위 (Out of Scope)
- 자기소개/프로필/포트폴리오 중심 랜딩 페이지
- 방문자 회원가입 및 로그인
- 댓글, 좋아요, 북마크 등 커뮤니티 인터랙션
- 다중 작성자(Multi-author) 및 권한 관리 시스템
- RSS 피드, 이메일 뉴스레터, 방문자 통계 대시보드 (v2 이후 필요 시 고려)

---

## 2. 핵심 사용자 시나리오 (User Flows)

### 2.1 방문자 흐름 (Reader Flow)
1. 메인 페이지(`/`)에 진입하면 상단 미니멀 헤더와 필터 컨트롤 아래로 최신순 세로 타임라인이 바로 나타난다.
2. 출처 필터(`전체` / `글` / `YouTube` / `Twitter` / `GitHub`), 태그 필터, 키워드 검색으로 관심 있는 기록을 찾는다.
3. 타임라인에서 출처별 카드를 탐색한다:
   - **YouTube 카드:** YouTube 심볼과 영상 제목을 확인하고, **펼치기** 버튼을 눌러 타임라인 카드 안에서 바로 영상을 재생한다.
   - **Twitter(X) 카드:** 트윗 작성자 프로필 사진, 이름/@핸들, 트윗 본문을 확인하고 필요 시 원본 트윗으로 이동한다.
   - **GitHub 카드:** `owner/repo`, 제목, 설명, 언어/스타 수 또는 Issue/PR 상태를 확인한다.
4. **짧은 글**은 출처 카드와 함께 작성자의 짧은 본문을 타임라인에서 바로 읽는다.
5. **장문 글**은 본문이 노출되지 않으며, 카드 제목이나 `상세보기 →` 액션을 클릭해 상세 페이지(`/posts/[id]`)로 이동한 뒤 전체 글을 읽는다.

### 2.2 작성자(본인) 흐름 (Owner Flow)
1. `/login` 페이지에서 Supabase Auth(이메일/비밀번호)로 로그인한다.
2. 상단 헤더의 `글쓰기` 버튼을 눌러 `/write` 웹 에디터로 이동한다.
3. 출처 타입(`일반 글` / `YouTube` / `Twitter` / `GitHub`)을 선택하거나 URL 입력란에 링크를 붙여넣는다.
   - URL 붙여넣기 시 출처 타입이 자동 감지되고, 서버 API를 통해 메타데이터가 자동 조회되어 우측/하단 프리뷰 카드로 표시된다.
   - 필요 시 추출된 메타데이터를 직접 보정한다(수집 실패 시 수동 입력 폴백 지원).
4. 표시 모드를 선택한다: `짧은 글` (메인 타임라인 노출) vs `장문` (메인에서 본문 숨김, 상세보기 전용).
5. 마크다운 에디터에서 본문을 작성하며 실시간 미리보기를 확인한다(이미지 드래그&드롭/붙여넣기로 Supabase Storage 업로드 포함).
6. 태그를 입력하고 `임시저장(draft)` 또는 `발행(published)`을 선택해 저장한다.
7. 발행 후 글 상세 페이지(`/posts/[id]`)에서 필요 시 **수정**, **삭제**, **PDF 저장**, **`.md` 파일 내보내기**를 수행한다.

---

## 3. 기능 요구사항 (Functional Requirements)

### 3.1 메인 페이지 (Timeline Feed — `/`)
- **미니멀 헤더:**
  - 블로그 이름(예: `kdh-blog`), 라이트/다크 모드 토글.
  - 비로그인 상태에서는 관리자용 버튼 노출을 최소화한다(로그인 진입은 `/login` 직접 이동 또는 은은한 푸터/키 아이콘 링크).
  - 로그인 상태(소유자)에서는 `글쓰기`(`/write`), 임시저장 필터/배지 확인, `로그아웃` 버튼을 노출한다.
- **탐색 컨트롤:**
  - 출처별 필터 탭: `전체` | `글` | `YouTube` | `Twitter` | `GitHub`
  - 태그 필터: 클릭 시 해당 태그의 글만 필터링(선택 해제 가능)
  - 키워드 검색: 제목, 본문, `source_meta` 주요 텍스트 대상 검색 (디바운스 또는 Enter/Submit 검색)
- **세로 타임라인 레이아웃:**
  - 날짜/시간 축과 타임라인 노드(연·월 또는 날짜 구분선 + 시간순 카드)가 이어지는 에디토리얼 스타일 피드.
  - 초기 N개(예: 15~20건) 로드 후 커서(또는 페이지) 기반 `더 보기` 버튼/무한 스크롤로 추가 로드.
- **표시 모드(`display_mode`)별 타임라인 렌더링 규칙:**
  - `short` (**짧은 글**): 출처 카드(또는 일반 글 제목)와 함께 작성자의 마크다운 본문을 메인 타임라인에 바로 렌더링한다. 개별 글 URL 공유 및 소유자 액션을 위해 상세 페이지 이동 링크도 제공한다.
  - `long` (**장문 / 제대로 쓴 글**): **메인 타임라인에서 본문을 완전히 숨긴다(스니펫/요약 본문도 미노출).** 출처 카드(또는 글 제목), 태그, 읽기 시간(예상 분) / `장문` 배지, `상세보기 →` 액션만 깔끔하게 표시하며, 클릭 시 상세 페이지(`/posts/[id]`)에서만 본문이 열린다.

### 3.2 출처별 카드 명세 & URL 메타데이터 수집 (`POST /api/metadata`)
- **수집 원칙 및 스냅샷 보존:**
  - 외부 URL 메타데이터 파싱은 CORS 이슈 방지 및 보안(인증/토큰 보호)을 위해 Next.js 서버 API 라우트(`POST /api/metadata`)에서 수행한다.
  - 추출된 메타데이터는 글 저장 시 `posts.source_meta` (`JSONB`) 컬럼에 **스냅샷으로 저장**한다. 이를 통해 추후 원본 영상/트윗/레포가 삭제되거나 비공개 전환되어도 타임라인 기록이 깨지지 않도록 보존한다.
  - 외부 API 장애, 비공개 게시물, rate limit 등으로 자동 추출에 실패할 경우, 에디터가 오류 안내와 함께 메타데이터 필드를 직접 입력/수정할 수 있는 **수동 입력 폴백(Fallback)**을 제공한다.

#### 1) 일반 글 (`text`)
- **구성:** 제목(필수) + 본문.
- **타임라인 표시:**
  - `short`: 제목 + 짧은 본문 인라인 노출.
  - `long`: 제목 + 태그 + 읽기 시간/장문 배지 + `상세보기 →` 만 노출(본문 숨김).

#### 2) YouTube (`youtube`)
- **지원 URL 패턴:** `youtube.com/watch?v=...`, `youtu.be/...`, `youtube.com/shorts/...`, `youtube.com/live/...`
- **수집 메타데이터 (`source_meta`):**
  - `videoId`, `title`, `channelName`, `thumbnailUrl`
- **수집 방식:** YouTube oEmbed 엔드포인트(`youtube.com/oembed`) + URL 파싱으로 `videoId` 및 고해상도 썸네일 URL 확보.
- **타임라인 카드 UI:**
  - **YouTube 심볼(브랜드 아이콘) + 영상 제목**(필요 시 채널명 서브텍스트)을 간결하게 표시한다.
  - **펼치기(Expand / Collapse) 토글 버튼**을 제공하며, 클릭 전까지는 가벼운 헤더/카드 상태만 유지하고 **클릭 시 카드 내부에 YouTube `iframe` 임베드 플레이어를 마운트하여 즉시 재생**한다(초기 피드 렌더링 성능 최적화).

#### 3) Twitter / X (`twitter`)
- **지원 URL 패턴:** `x.com/{user}/status/{id}`, `twitter.com/{user}/status/{id}`
- **수집 메타데이터 (`source_meta`):**
  - `tweetId`, `authorName`, `authorHandle`, `authorAvatarUrl`, `tweetText`, `createdAt`, `mediaUrls` (선택)
- **수집 전략:**
  - X 공식 oEmbed는 작성자 프로필 사진 URL을 직접 제공하지 않으므로, 서버에서 **FxTwitter API (`https://api.fxtwitter.com/{user}/status/{id}`)** 또는 Twitter Syndication API를 우선 호출하여 프로필 이미지·작성자·본문을 구조화해 가져온다.
  - 우선 소스 실패 시 공식 oEmbed API 파싱으로 폴백하고, 그래도 부족한 필드는 에디터 수동 편집으로 보완한다.
  - 타임라인 렌더링 시 `authorAvatarUrl` 로딩이 깨지거나 없을 경우를 대비해 작성자 이름 기반 **이니셜 아바타 폴백**을 적용한다.
- **타임라인 카드 UI:**
  - **Twitter/X 심볼 + 트윗 작성자 프로필 사진 + 작성자 이름 / `@핸들` + 트윗 본문**을 카드 형태로 표시하고, 우상단 등에 원본 트윗 외부 링크를 제공한다.

#### 4) GitHub (`github`)
- **지원 URL 패턴:**
  - Repository: `github.com/{owner}/{repo}`
  - Issue: `github.com/{owner}/{repo}/issues/{number}`
  - Pull Request: `github.com/{owner}/{repo}/pull/{number}`
- **수집 메타데이터 (`source_meta`):**
  - `kind` (`repo` | `issue` | `pr`), `owner`, `repo`, `title`, `description`, `language`, `stars`, `state` (`open` | `closed` | `merged`), `avatarUrl`, `number` (Issue/PR 시)
- **수집 방식:** GitHub REST API (`api.github.com/repos/...`) 호출. 선택적 환경변수 `GITHUB_TOKEN` 설정 시 인증 헤더를 포함해 API rate limit을 확장한다.
- **타임라인 카드 UI:**
  - **GitHub 심볼 + `owner/repo` 및 제목 + 설명/주요 언어/스타 수**(또는 Issue·PR 상태 배지: `Open` / `Closed` / `Merged`)를 표시하고 원본 GitHub 링크를 제공한다.

### 3.3 글 상세 페이지 (`/posts/[id]`)
- **콘텐츠 구성:**
  - 상단 메타 영역: 작성일시, 수정일시(수정된 경우), 출처 타입 배지, 태그, 예상 읽기 시간.
  - 출처 원본 카드: YouTube 임베드(상세 페이지에서는 기본 펼침 또는 즉시 재생 가능), Twitter 프로필+본문 카드, GitHub 카드.
  - 마크다운 본문: GitHub Flavored Markdown(GFM), 코드 블록 신택스 하이라이팅 및 복사 버튼, 인용구, 표, 이미지, 제목 기반 목차(장문일 때 유용).
- **본인 전용 액션 (Owner Only — 로그인한 소유자에게만 표시):**
  - `수정` (`/edit/[id]` 이동)
  - `삭제` (실수 방지를 위한 확인 다이얼로그 후 삭제)
  - **`.md` 파일 내보내기:**
    - YAML Frontmatter(`title`, `date`, `source_type`, `source_url`, `source_meta` 요약, `display_mode`, `tags`) + 마크다운 본문으로 구성된 UTF-8 `.md` 파일을 즉시 다운로드한다.
    - 파일명 규칙: `YYYY-MM-DD-{slug-or-id}.md`
  - **PDF 저장:**
    - 브라우저 인쇄/PDF 저장(`window.print()`) 시 작동하는 **인쇄 전용 클린 레이아웃(`@media print`)** 을 제공한다.
    - `@media print` 규칙: 상단 네비게이션, 필터, 액션 버튼(`수정`/`삭제`/`PDF`/`MD`), 테마 토글 등을 숨기고 본문과 출처 카드만 정갈하게 배치한다.
    - 페이지 나눔 제어(`break-inside: avoid`를 코드 블록, 인용구, 출처 카드, 이미지에 적용) 및 인쇄용 고대비 타이포그래피 적용.
    - YouTube `iframe`은 인쇄/PDF에서 빈 박스로 나오지 않도록 **썸네일 이미지 + 영상 제목 + URL 링크 카드**로 자동 대체 렌더링한다.

### 3.4 웹 에디터 (`/write`, `/edit/[id]`) — Owner Only
- 비로그인 또는 비소유자 접근 시 `/login`으로 리다이렉트.
- **출처 선택 & URL 자동 추출:**
  - 출처 타입 선택 버튼: `일반 글` | `YouTube` | `Twitter` | `GitHub`
  - URL 입력란: URL 붙여넣기 시 도메인을 분석해 출처 타입을 자동 전환하고 `POST /api/metadata` 호출(로딩 상태 및 재조회 버튼 제공).
  - 불러온 메타데이터 카드의 실시간 프리뷰 및 수동 편집 패널(토글로 열고 제목·설명·본문·아바타 등을 보정 가능).
- **표시 모드 토글:**
  - `짧은 글` (메인 타임라인에 본문 바로 노출) vs `장문` (메인에서 본문 숨김, 상세보기 전용).
- **제목 입력:**
  - 일반 글(`text`)은 제목 필수.
  - 출처 기반 글(`youtube`, `twitter`, `github`)은 제목 선택 입력(비워둘 경우 출처 제목 또는 트윗/코멘트 요약을 대체 레이블로 활용).
- **마크다운 에디터:**
  - 작성(Write) / 미리보기(Preview) 분할 뷰(모바일에서는 탭 전환).
  - 기본 포맷 툴바(제목, 굵게, 기울임, 링크, 코드 블록, 인용, 이미지 업로드).
  - 이미지 업로드: 드래그&드롭, 클립보드 붙여넣기(`Ctrl/Cmd+V`), 파일 선택을 지원하며 Supabase Storage `post-images` 버킷에 업로드 후 마크다운 이미지 문법 자동 삽입.
- **메타 및 저장:**
  - 태그 입력(엔터/쉼표로 칩 추가 및 삭제).
  - 발행 상태: `임시저장 (draft)` / `발행 (published)`.

### 3.5 인증 및 보안 (Supabase Auth + RLS)
- **단일 소유자 모델:** 이메일/비밀번호 로그인(`/login`)만 제공하며, 공개 회원가입 UI는 제공하지 않는다(Supabase 대시보드에서 본인 계정 1개 생성 또는 소유자 UID/이메일 고정).
- **접근 제어:**
  - Next.js 미들웨어/서버 컴포넌트에서 세션 검증을 수행해 `/write`, `/edit/[id]` 및 쓰기 API를 보호한다.
  - Supabase Row Level Security(RLS)를 DB와 Storage 레벨에서 강제하여, 비인가 요청이 API를 우회해 직접 Supabase에 쓰거나 `draft` 글을 열람하지 못하도록 차단한다.

---

## 4. 데이터 모델 설계 (Supabase Postgres & Storage)

### 4.1 `posts` 테이블
| 컬럼명 | 타입 | 제약조건 | 설명 |
|---|---|---|---|
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | 글 고유 식별자 |
| `author_id` | `uuid` | `NOT NULL REFERENCES auth.users(id)` | 작성자(소유자) UID |
| `title` | `text` | `NULL` (일반 글은 앱/체크 레벨에서 필수) | 글 제목 |
| `slug` | `text` | `UNIQUE NULL` | 내보내기 파일명 및 URL 식별 보조용(선택) |
| `content` | `text` | `NOT NULL DEFAULT ''` | 마크다운 본문 |
| `source_type` | `text` | `NOT NULL CHECK (source_type IN ('text', 'youtube', 'twitter', 'github'))` | 출처 유형 |
| `source_url` | `text` | `NULL` | 출처 원본 URL |
| `source_meta` | `jsonb` | `NOT NULL DEFAULT '{}'::jsonb` | 출처 메타데이터 스냅샷 |
| `display_mode` | `text` | `NOT NULL DEFAULT 'short' CHECK (display_mode IN ('short', 'long'))` | 메인 노출 방식 (`short` / `long`) |
| `tags` | `text[]` | `NOT NULL DEFAULT '{}'` | 태그 목록 |
| `status` | `text` | `NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published'))` | 발행 상태 |
| `published_at` | `timestamptz` | `NULL` | 최초 발행 시각 (타임라인 정렬 기준) |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | 생성 시각 |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | 수정 시각 (트리거로 자동 갱신) |

#### 인덱스 설계
- **타임라인 최신순 조회:** `CREATE INDEX idx_posts_timeline ON posts (status, published_at DESC NULLS LAST, created_at DESC);`
- **출처 필터 조회:** `CREATE INDEX idx_posts_source_type ON posts (source_type, published_at DESC);`
- **태그 필터 조회:** `CREATE INDEX idx_posts_tags_gin ON posts USING GIN (tags);`
- **키워드 검색용 인덱스:** `pg_trgm` 확장 기반 GIN 인덱스 또는 `title`, `content`, `source_meta::text` 대상 검색 인덱스(`idx_posts_search`).

#### RLS 정책 요약 (`posts`)
- **SELECT:** `status = 'published'` 인 행은 `anon`, `authenticated` 모두 조회 가능. `status = 'draft'` 인 행은 `auth.uid() = author_id` 인 소유자만 조회 가능.
- **INSERT / UPDATE / DELETE:** `auth.uid() = author_id` (및 필요 시 환경/DB 설정으로 단일 소유자 UID 검증)에게만 허용.

### 4.2 `source_meta` JSONB 타입별 스키마 예시

**YouTube (`source_type = 'youtube'`)**
```json
{
  "videoId": "dQw4w9WgXcQ",
  "title": "영상 제목 예시",
  "channelName": "채널명",
  "thumbnailUrl": "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg"
}
```

**Twitter / X (`source_type = 'twitter'`)**
```json
{
  "tweetId": "1860000000000000000",
  "authorName": "작성자 표시명",
  "authorHandle": "username",
  "authorAvatarUrl": "https://pbs.twimg.com/profile_images/.../photo.jpg",
  "tweetText": "트윗 본문 텍스트...",
  "createdAt": "2026-12-10T10:00:00Z",
  "mediaUrls": ["https://pbs.twimg.com/media/...jpg"]
}
```

**GitHub (`source_type = 'github'`)**
```json
{
  "kind": "repo",
  "owner": "vercel",
  "repo": "next.js",
  "title": "vercel/next.js",
  "description": "The React Framework",
  "language": "TypeScript",
  "stars": 125000,
  "state": null,
  "number": null,
  "avatarUrl": "https://avatars.githubusercontent.com/u/14985020?v=4"
}
```
*(Issue/PR의 경우 `kind`가 `'issue'` 또는 `'pr'`, `title`은 이슈/PR 제목, `state`는 `'open' | 'closed' | 'merged'`, `number`에 번호 저장)*

### 4.3 Storage 버킷 (`post-images`) 권한 정책
- **버킷 설정:** Public 버킷으로 생성(발행된 글의 이미지를 방문자가 바로 볼 수 있도록 Public Read 허용).
- **RLS 정책 (`storage.objects`):**
  - `SELECT`: `bucket_id = 'post-images'` 에 대해 전체 허용(Public read).
  - `INSERT / UPDATE / DELETE`: `bucket_id = 'post-images'` 이면서 인증된 소유자(`auth.uid()` 검증)에게만 허용.

---

## 5. 시스템 아키텍처 & 라우트/API 설계

### 5.1 기술 스택
| 영역 | 기술 선택 | 선정 이유 |
|---|---|---|
| 프레임워크 | Next.js (App Router) + TypeScript | SSR/서버 컴포넌트로 빠른 초기 타임라인 로딩과 API 라우트를 통한 CORS 없는 메타데이터 수집 |
| 스타일링 | Tailwind CSS | 반응형 레이아웃, 다크/라이트 모드, `@media print` 인쇄 스타일링의 빠른 구현 |
| 백엔드 / DB / 인증 / 스토리지 | Supabase (`@supabase/ssr`, `@supabase/supabase-js`) | Postgres + RLS + Auth + Image Storage 통합 관리 |
| 마크다운 렌더링 | `react-markdown` + `remark-gfm` + `rehype-pretty-code` (또는 `shiki`) | GFM 지원 및 미려한 코드 블록 신택스 하이라이팅 |
| 아이콘 | `lucide-react` + 출처 브랜드 SVG 심볼 | UI 아이콘 일관성 및 YouTube / X / GitHub 정품 심볼 표현 |
| 타이포그래피 & 모션 | `Pretendard` (`Pretendard Variable`, 필수 기본 서체) + `JetBrains Mono` (코드·메타 전용), `framer-motion` (또는 CSS 스프링 트랜지션) | 가독성 높은 한영·코드 서체 조합 및 부드러운 펼침/호버 모션 구현 |

### 5.2 페이지 라우트
| 경로 | 접근 권한 | 역할 |
|---|---|---|
| `/` | 전체 공개 (본인 로그인 시 `draft` 포함 옵션) | 메인 타임라인 피드, 출처/태그/검색 필터 |
| `/posts/[id]` | 공개 (단, `draft`는 소유자만) | 글 상세 보기 (장문 본문 열람, 본인용 수정/삭제/PDF/`.md` 내보내기) |
| `/write` | 소유자 전용 (`Owner Only`) | 새 글 작성 웹 에디터 |
| `/edit/[id]` | 소유자 전용 (`Owner Only`) | 기존 글 수정 웹 에디터 |
| `/login` | 비로그인 사용자 | 소유자 단일 로그인 화면 |

### 5.3 API 라우트
| 엔드포인트 | 접근 권한 | 역할 |
|---|---|---|
| `POST /api/metadata` | 소유자 전용 (`Owner Only`) | 입력된 URL을 검증하고 출처(`youtube`/`twitter`/`github`)별 메타데이터를 서버에서 추출해 JSON 반환 |
| `GET /api/posts/[id]/export?format=md` | 소유자 전용 (`Owner Only`) | 해당 글의 YAML Frontmatter + 본문을 `.md` 파일 스트림(`Content-Disposition: attachment`)으로 반환 (클라이언트 다운로드 보조 또는 서버 다운로드 전담) |

---

## 6. UI/UX 디자인 방향 (Visual & Interaction Guidelines)

> 디자인 개념과 CSS 구현 원리를 학습용으로 정리한 문서는 [DESIGN_GLOSSARY.md](./DESIGN_GLOSSARY.md)에서 확인할 수 있습니다.

### 6.1 레퍼런스 기반 비주얼 컨셉 ("Prismatic Dark-Glass Editorial")
- **다크 퍼스트 옵시디언 캔버스 (기본 Dark, Light 모드 토글 지원):** 순흑~딥 옵시디언 배경(`#07080B` ~ `#0D0F14`) 위에 아주 은은한 딥 블루·바이올렛 계열 대기광(Ambient Radial Glow)과 미세한 노이즈 텍스처로 깊이감을 형성한다.
- **프리즘 · 크로마틱 포인트 (Prismatic Spectrum Accent):** 전체 UI는 절제된 모노크롬(흑/백/딥그레이)을 유지하되, 검색 Pill 바 포커스·활성 필터·카드 호버·출처 심볼 배후 등 핵심 인터랙션 지점에만 블루→시안→앰버→코랄→바이올렛 스펙트럼의 **얇은 이리데슨트 그라디언트 보더(`1~1.5px`)** 와 **은은한 색수차/프리즘 글로우(Chromatic Blur Glow)** 를 적용한다.
- **레이어드 다크 글래스 & 크리스프 포컬 요소:** 큰 라운드 모서리(`20~28px`, 검색창·필터 칩은 완전한 `rounded-full` Pill 형태), 반투명 다크 글래스 카드(`backdrop-blur` + `white/10` 헤어라인 보더), 시선을 집중시키는 핵심 포컬 컨트롤(예: 검색 Pill 바, 활성 팝오버/모달)에는 높은 명도 대비와 얇은 스펙트럼 링을 활용한다. 미디어 썸네일이나 장식 배너에는 은은한 옵티컬/플루티드 글래스(Fluted/Ribbed Glass) 질감을 절제해 포인트로 활용할 수 있다.
- **도트 매트릭스 · 파티클 웨이브 & 림 글로우 (Luminous Dot-Matrix & Rim Light):** 상단 미니멀 헤더 배후나 빈 상태(Empty state)·포컬 영역에 가벼운 CSS/Canvas 기반의 은은한 아이스 블루(`#60A5FA` / `#7DD3FC`) 미세 도트 매트릭스·파티클 웨이브 질감을 절제해 배치하고, 호버/포커스된 라운드 카드 테두리에 부드러운 광원 림 글로우(Rim Glow)가 스며들도록 연출한다(본문 가독성을 방해하지 않는 저휘도 배경 레이어로 제한).

### 6.2 타임라인 축 · 노드 & 플로팅 액션
- 화면 좌측에 얇고 정갈한 세로 헤어라인 레일(`1px`, `white/15`)과 **원형 링 노드(날짜·인덱스 또는 출처 노드)** 를 배치해 시간의 흐름을 구조적으로 드러낸다.
- 카드 호버 또는 선택 시 해당 타임라인 노드에 부드러운 라이트 헤일로(Glow Halo)가 점등된다.
- 로그인한 본인(소유자) 화면에서는 우하단에 깔끔한 원형 `+` 글쓰기 플로팅 버튼(FAB) 또는 미니멀 헤더 액션을 제공한다.

### 6.3 출처별 카드 & 심볼 백라이트 표현
- 각 출처 심볼 배후에 다크 글래스 위로 은은하게 번지는 크로마틱 백라이트(Chromatic Halo)를 배치해 어두운 피드에서도 출처가 직관적이고 세련되게 구분되도록 한다:
  - **일반 글:** 정갈한 화이트/글래스 문서 심볼 + 에디토리얼 카드.
  - **YouTube:** YouTube 심볼(은은한 웜/프리즘 글로우) + 영상 제목 + 펼치기 클릭 시 부드러운 스프링 모션으로 인라인 플레이어 확장.
  - **Twitter / X:** X 심볼 + 원형 프로필 아바타(얇은 링 보더) + 이름/`@핸들` + 반투명 다크 글래스 인용 카드.
  - **GitHub:** GitHub 심볼 + 모노스페이스(`JetBrains Mono`) `owner/repo` 헤더 + 언어 컬러 도트·스타 수/Issue·PR 상태 배지.

### 6.4 타이포그래피, 모션 & 반응형/인쇄(PDF) 스타일
- **타이포그래피:** **`Pretendard` (`Pretendard Variable`)를 전 영역(한글·영문·숫자·제목·본문·UI)의 필수 기본 서체로 사용**하고, 코드 블록·날짜·`owner/repo` 같은 모노스페이스 메타데이터에만 `JetBrains Mono`를 사용한다. 장문 상세 페이지에서는 넓은 행간과 `max-w-2xl` ~ `max-w-3xl` 가독성 폭을 유지한다.
- **모션:** 뚝뚝 끊기는 상태 전환 대신 부드러운 스프링/감속 커브로 YouTube 펼침, 카드 호버 글로우, 필터 전환을 처리(`prefers-reduced-motion` 존중).
- **반응형:** 데스크톱은 넉넉한 여백과 좌측 타임라인 레일을, 모바일은 간결한 상단/좌측 라인과 가로 스크롤 가능한 Pill 필터 칩을 제공한다.
- **인쇄/PDF (`@media print`):** 웹 기본 테마는 다크 퍼스트이지만, PDF 저장 시에는 자동으로 순백(`#ffffff`) 배경 + 짙은 먹색(`#111827`) 본문으로 전환하고 헤더·필터·버튼·글로우 효과를 제거(`print:hidden`)해 깔끔한 문서형 PDF가 출력되도록 한다.

---

## 7. 구현 마일스톤 (Implementation Phases)

- **Phase 1: 기반 구축 & 인증**
  - Next.js(App Router) + TypeScript + Tailwind CSS 초기 프로젝트 구성
  - Supabase 연동(`@supabase/ssr`), `posts` 테이블·인덱스·RLS 및 `post-images` Storage 버킷 마이그레이션 SQL 작성
  - `/login` 소유자 로그인 및 라우트 보호 미들웨어 구현
- **Phase 2: URL 메타데이터 추출 API**
  - `POST /api/metadata` 구현 (YouTube oEmbed, Twitter FxTwitter/Syndication + oEmbed 폴백, GitHub REST API)
  - URL 타입 자동 판별 유틸리티 및 메타데이터 파싱 유닛 테스트
- **Phase 3: 메인 타임라인 & 출처별 카드 UI**
  - `/` 메인 타임라인 레이아웃, 세로 타임라인 축, 더 보기 페이징
  - 출처별 카드(YouTube 펼치기 임베드, Twitter 프로필 사진+본문, GitHub 레포/이슈/PR 카드)
  - `short` vs `long` 표시 모드 분기 렌더링, 출처/태그/검색 필터링
- **Phase 4: 마크다운 웹 에디터**
  - `/write`, `/edit/[id]` 에디터 UI (출처 선택, URL 자동 추출 & 수동 보정, `short`/`long` 토글)
  - 마크다운 작성/실시간 미리보기, Supabase Storage 이미지 업로드, 태그 입력, `draft`/`published` 저장
- **Phase 5: 상세 페이지, 내보내기 & 마무리 검증**
  - `/posts/[id]` 상세 페이지 (GFM + 코드 하이라이팅 + 목차/읽기 시간)
  - 본인 전용 `.md` 파일 내보내기 (YAML Frontmatter 포함) 및 `@media print` PDF 저장 최적화
  - 다크/라이트 모드, 모바일 반응형, 접근성 및 E2E 동작 검증

---

## 8. 오픈 질문 / 확인 사항 (Review Checkpoints)

PRD를 코드 구현으로 넘기기 전에, 아래 3가지 디테일에 대해 조정하고 싶은 부분이 있다면 말씀해 주세요:

1. **블로그 타이틀/헤더 표기:** 메인 상단 헤더의 블로그 이름을 그대로 `kdh-blog`로 둘지, 원하시는 다른 이름(예: `KDH Log` 등)이 있는지요?
2. **짧은 글(`short`)의 상세 페이지 접근:** 짧은 글도 공유용 고유 URL이나 본인용 PDF/`.md` 내보내기를 위해 `/posts/[id]` 상세 페이지 진입을 허용하도록 설계했습니다(메인 타임라인에서는 바로 읽히고, 필요 시 상세 링크로 진입). 이 흐름이 괜찮으신가요?
3. **Supabase 프로젝트 준비 여부:** 이미 생성해 두신 Supabase 프로젝트(URL / Publishable Key)가 있는지, 아니면 구현 시점에 새로 연결할 수 있도록 `.env.example`과 SQL 마이그레이션 파일까지 함께 준비해 드릴까요?
