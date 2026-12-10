# kdh-blog

자기소개 대신 **시간순 세로 타임라인**으로 다양한 출처(일반 글 · YouTube · Twitter/X · GitHub)의 생각과 장문 아티클을 기록하는 1인 멀티소스 타임라인 블로그입니다.

- 기획/요구사항: [docs/PRD.md](./docs/PRD.md)
- 디자인 용어 학습 가이드: [docs/DESIGN_GLOSSARY.md](./docs/DESIGN_GLOSSARY.md)

## 주요 기능
- **타임라인 피드 (`/`):** 출처 필터(`전체`/`글`/`YouTube`/`Twitter`/`GitHub`), 태그, 키워드 검색 지원
- **길이별 차등 노출:** `short` 글은 타임라인에 본문 바로 노출, `long` 장문은 메인에서 본문을 숨기고 상세 페이지(`/posts/[id]`)에서만 열람
- **출처별 자동 메타데이터 카드:**
  - **YouTube:** 심볼 + 영상 제목, 펼치기 토글로 인라인 `iframe` 영상 재생
  - **Twitter / X:** 작성자 프로필 아바타 + 이름/`@핸들` + 트윗 본문 (로딩 실패 시 이니셜 폴백)
  - **GitHub:** `owner/repo` / Issue / Pull Request 카드 + 언어/스타 수/상태 배지
- **웹 에디터 (`/write`, `/edit/[id]`):** 마크다운 작성/분할 미리보기, URL 자동 추출 & 수동 보정, Supabase Storage 이미지 업로드, 임시저장(`draft`)/발행(`published`)
- **본인 전용 내보내기 (`/posts/[id]`):** YAML Frontmatter 포함 `.md` 파일 다운로드 및 `@media print` 최적화 PDF 저장

## 로컬 실행 및 Supabase 연동 방법

### 1. 의존성 설치
```bash
pnpm install
```

### 2. Supabase 없이 데모 미리보기
환경 변수가 설정되지 않으면 자동으로 **Demo Mode**로 동작하며, 샘플 타임라인 글(`short` / `long` / YouTube / Twitter / GitHub)과 상세 페이지, `.md`/PDF 내보내기를 바로 체험할 수 있습니다.
```bash
pnpm dev
```

### 3. 실제 Supabase 프로젝트 연결
1. [Supabase](https://supabase.com/)에서 새 프로젝트를 생성합니다.
2. Supabase Dashboard → **SQL Editor**에서 [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql) 전체 내용을 실행해 테이블, 인덱스, RLS 정책, `post-images` 스토리지 버킷을 생성합니다.
3. Supabase Dashboard → **Authentication → Users → Add user**에서 본인 계정(이메일/비밀번호)을 1개 생성합니다.
4. `.env.example`을 복사해 `.env.local`을 만들고 값을 채웁니다:
```bash
cp .env.example .env.local
```
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your-key
NEXT_PUBLIC_SITE_TITLE=kdh-blog
OWNER_EMAIL=your-email@example.com
GITHUB_TOKEN=
```
> Supabase Auth + RLS 정책으로 쓰기 권한을 보호하므로 **Publishable Key**만 있으면 동작합니다(`Secret Key` / `sb_secret_...`는 클라이언트용 `NEXT_PUBLIC_`에 절대 넣지 마세요).
5. 개발 서버를 실행하고 `/login`에서 로그인한 뒤 글을 작성합니다.

## 검증 명령
```bash
pnpm typecheck
pnpm test
pnpm build
```

## 라이선스

프로젝트 소스는 [GNU AGPLv3](./LICENSE)로 배포합니다. 원본 저장소 출처 표기와 네트워크 운영 시 소스 제공 조건은 [NOTICE](./NOTICE)를 확인하세요.
