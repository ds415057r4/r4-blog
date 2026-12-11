<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## UI 디자인 토큰

- 새 UI와 스타일을 수정할 때 색상, 간격, 글꼴, 모서리 등은 코드에 정의된 토큰이나 Tailwind의 이름 있는 스케일을 사용한다.
- 테마에 따라 바뀌는 색은 `src/app/globals.css`의 의미 기반 CSS 변수를 우선 사용한다. 새 색이 필요하면 토큰을 먼저 정의하고 컴포넌트는 이름으로 참조한다.
- 컴포넌트와 일반 스타일 규칙에 HEX, RGB, HSL 등 색상 리터럴을 새로 넣지 않는다. 스타일 변경을 마치면 `pnpm check:design-tokens`를 실행한다.
