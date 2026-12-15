# kdh-blog

자기소개 대신 **시간순 세로 타임라인**으로 다양한 출처(일반 글 · YouTube · Twitter/X · GitHub)의 생각과 장문 아티클을 기록하는 1인 멀티소스 타임라인 블로그입니다.

- 기획/요구사항: [docs/PRD.md](./docs/PRD.md)
- 디자인 용어 학습 가이드: [docs/DESIGN_GLOSSARY.md](./docs/DESIGN_GLOSSARY.md)

## 주요 기능
- **타임라인 피드 (`/`):** 출처 필터(`전체`/`글`/`YouTube`/`Twitter`/`GitHub`), 태그, 키워드 검색 지원
- **본문 미리보기:** 타임라인에는 본문을 최대 세 줄로 표시합니다. 더 긴 글에는 말줄임표가 붙고, 상세 페이지에서 전체 본문을 읽을 수 있습니다.
- **시리즈 (`/series`):** 작성자가 글을 묶고 회차 순서를 정합니다. 독자는 발행된 회차를 지정된 순서로 읽을 수 있습니다.
- **출처별 자동 메타데이터 카드:**
  - **YouTube:** 심볼 + 영상 제목, 펼치기 토글로 인라인 `iframe` 영상 재생
  - **Twitter / X:** 작성자 프로필 아바타 + 이름/`@핸들` + 트윗 본문 (로딩 실패 시 이니셜 폴백)
  - **GitHub:** `owner/repo` / Issue / Pull Request 카드 + 언어/스타 수/상태 배지
- **웹 에디터 (`/write`, `/edit/[id]`):** 마크다운 작성/분할 미리보기, URL 자동 추출 & 수동 보정, Supabase Storage 이미지 업로드, 임시저장(`draft`)/발행(`published`)
- **본인 전용 내보내기 (`/posts/[id]`):** YAML Frontmatter 포함 `.md` 파일 다운로드 및 `@media print` 최적화 PDF 저장
- **RSS · SEO 기본 (`/rss.xml`, `/sitemap.xml`, `/robots.txt`):** 발행된 글 RSS 2.0 피드, 동적 사이트맵·크롤러 규칙 및 글·시리즈 Open Graph 메타데이터 제공
- **방문자 · 성능 통계 (Vercel Web Analytics & Speed Insights):** Vercel 프로젝트 대시보드에서 **Analytics**와 **Speed Insights**를 활성화하면 페이지별 조회수·유입 통계와 Core Web Vitals를 수집합니다(로그인한 소유자 방문 및 관리 경로는 자동 제외).
- **봇 차단 (Vercel BotID):** `/api/posts` 및 `/api/metadata` 요청을 클라이언트 챌린지(`src/instrumentation-client.ts`)와 서버 검증(`checkBotId`)으로 보호합니다. Vercel 프로젝트 대시보드에서 **BotID**를 활성화하면 프로덕션에서 동작합니다.

## 로컬 실행 및 Supabase 연동 방법

### 1. 의존성 설치
```bash
pnpm install
```

### 2. Supabase 없이 데모 미리보기
환경 변수가 설정되지 않으면 자동으로 **Demo Mode**로 동작하며, 샘플 타임라인 글(일반 글 / YouTube / Twitter / GitHub)과 상세 페이지, `.md`/PDF 내보내기를 바로 체험할 수 있습니다.
```bash
pnpm dev
```

### 3. 실제 Supabase 프로젝트 연결
1. [Supabase](https://supabase.com/)에서 새 프로젝트를 생성합니다.
2. Supabase Dashboard → **SQL Editor**에서 [`supabase/migrations/`](./supabase/migrations/)의 SQL을 번호순으로 한 번씩 실행합니다. [`005`](./supabase/migrations/005_author_curated_series.sql)는 시리즈 기능을 추가하고, [`006`](./supabase/migrations/006_remove_post_display_mode.sql)은 기존 글의 표시 모드 컬럼을 제거합니다. 컬럼을 이미 삭제한 프로젝트에서는 `006`을 건너뛰어도 됩니다.
3. Supabase Dashboard → **Authentication → Users**에서 소유자 계정을 만들거나 확인합니다. SQL Editor에서 아래 이메일을 해당 계정의 이메일로 바꿔 실행합니다. 데이터베이스는 이 계정의 Auth ID에 글 작성·수정·삭제와 이미지 업로드 권한을 부여합니다.

```sql
insert into blog_private.owner_account (user_id)
select id from auth.users where lower(email) = lower('your-email@example.com')
on conflict (singleton) do update set user_id = excluded.user_id;
```

4. `.env.example`을 복사해 `.env.local`을 만들고 `OWNER_EMAIL`에 위와 같은 이메일을 설정합니다.
```bash
cp .env.example .env.local
```
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your-key
NEXT_PUBLIC_SITE_TITLE="가소성 — Blog"
NEXT_PUBLIC_SITE_URL=https://your-blog.example.com
OWNER_EMAIL=your-email@example.com
GITHUB_TOKEN=
```
> Supabase Auth + RLS 정책으로 쓰기 권한을 보호하므로 **Publishable Key**만 있으면 동작합니다(`Secret Key` / `sb_secret_...`는 클라이언트용 `NEXT_PUBLIC_`에 절대 넣지 마세요).
5. Supabase Dashboard의 **Authentication → Multi-Factor**에서 인증 앱(TOTP)의 등록과 검증을 활성화합니다. 개발 서버를 실행한 뒤 헤더의 로그인 버튼을 누릅니다. 소유자 비밀번호가 확인되면 인증 앱에 QR 코드를 등록하고 6자리 코드를 입력합니다. 이후 로그인에서는 이미 등록한 인증 앱의 코드만 입력하면 됩니다.

`004_require_owner_mfa.sql`은 MFA를 완료한 소유자 세션에만 글 쓰기, 삭제, 임시저장 및 비공개 이미지 접근을 허용합니다. 기존 환경의 경우 인증 화면을 제공하는 새 앱 버전과 함께 적용합니다.

기존 시리즈를 기준 글 방식으로 옮기려면 새 앱을 배포하기 전에 [`008_series_root_posts.sql`](./supabase/migrations/008_series_root_posts.sql)을 적용합니다. 기존 첫 회차가 기준 글이 되고, 회차가 없던 시리즈는 편집 화면에서 기준 글을 지정할 수 있습니다.

글 상세에서 `하위 콘텐츠 만들기`를 사용하려면 [`009_create_series_child.sql`](./supabase/migrations/009_create_series_child.sql)을 이어서 적용합니다.

하위 글의 단문·장문 구분과 `장문만 보기`를 사용하려면 새 앱을 배포하기 전에 [`010_series_episode_formats.sql`](./supabase/migrations/010_series_episode_formats.sql)을 적용합니다.

단문을 제목 없이 저장하려면 [`011_untitled_series_notes.sql`](./supabase/migrations/011_untitled_series_notes.sql)을 이어서 적용합니다.

이미지 게시물을 저장하려면 [`012_image_posts.sql`](./supabase/migrations/012_image_posts.sql)을 적용합니다. 업로드와 공개 권한은 기존 `post-images` 버킷을 사용합니다.

첨부 파일은 비공개 `post-images` 버킷에 보관됩니다. 발행된 글이 참조하는 이미지만 방문자에게 표시됩니다. 기존 블로그 글은 이전 Supabase 이미지 링크를 자동으로 변환합니다. 이미 배포하거나 내보낸 문서에 남은 직접 다운로드 URL은 링크를 새 블로그 이미지 주소로 바꾸거나 Markdown을 다시 내보내야 합니다.

## 검증 명령
```bash
pnpm typecheck
pnpm test
pnpm build
```

## 라이선스

프로젝트 소스는 [GNU AGPLv3](./LICENSE)로 배포합니다. 원본 저장소 출처 표기와 네트워크 운영 시 소스 제공 조건은 [NOTICE](./NOTICE)를 확인하세요.
