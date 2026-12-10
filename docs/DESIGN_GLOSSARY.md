# Prismatic Dark-Glass Editorial 디자인 용어 학습 가이드

이 문서는 Google Gemini, DeepMind, 그리고 첨부해 주신 5장의 레퍼런스 이미지에서 공통적으로 나타나는 현대 AI·에디토리얼 웹 디자인 용어들을 체계적으로 정리한 학습용 가이드입니다. `kdh-blog`의 실제 UI 스타일에도 이 개념들이 그대로 녹아 있습니다.

---

## 목차
1. [Material 3 / Material 3 Expressive](#1-material-3--material-3-expressive-구글-공식-디자인-언어)
2. [Soft / Organic Minimalism](#2-soft--organic-minimalism-소프트-미니멀리즘)
3. [Dark-First Obsidian Canvas & Ambient Radial Glow](#3-dark-first-obsidian-canvas--ambient-radial-glow-옵시디언-캔버스--대기광)
4. [Tonal Surface Layering](#4-tonal-surface-layering-토널-서페이스-계층)
5. [Layered Dark Glass / Glassmorphism](#5-layered-dark-glass--glassmorphism-레이어드-다크-글래스)
6. [Prismatic / Iridescent Gradient Border](#6-prismatic--iridescent-gradient-border-프리즘--이리데슨트-보더)
7. [Chromatic Dispersion / Chromatic Blur Glow](#7-chromatic-dispersion--chromatic-blur-glow-색수차--크로마틱-백라이트)
8. [Fluted / Ribbed / Reeded Glass](#8-fluted--ribbed--reeded-glass-플루티드--옵티컬-글래스)
9. [Luminous Dot-Matrix / Halftone Particle Wave](#9-luminous-dot-matrix--halftone-particle-wave-도트-매트릭스--파티클-웨이브)
10. [Rim Light / Rim Glow](#10-rim-light--rim-glow-림-라이트--림-글로우)
11. [Pill Geometry & Large Radius](#11-pill-geometry--large-radius-필-지오메트리--라지-라디우스)
12. [Hairline Rail & Ring Node Timeline](#12-hairline-rail--ring-node-timeline-헤어라인-레일--원형-링-노드)
13. [Humanist Geometric Typography & Editorial Rhythm](#13-humanist-geometric-typography--editorial-rhythm-휴머니스트-서체--에디토리얼-가독성)
14. [Spring / Fluid Micro-Motion & Reduced Motion](#14-spring--fluid-micro-motion--reduced-motion-스프링--플루이드-모션)
15. [Editorial `@media print` Adaptation](#15-editorial-media-print-adaptation-다크-ui--순백-문서형-pdf-전환)
16. [치트시트: AI나 디자이너에게 스타일을 요청할 때 쓰는 키워드 조합 공식](#치트시트-ai나-디자이너에게-스타일을-요청할-때-쓰는-키워드-조합-공식)

---

## 1. Material 3 / Material 3 Expressive (구글 공식 디자인 언어)
- **영문/한글 명칭:** Material 3 (Material You) / Material 3 Expressive
- **쉬운 직관적 설명:** 구글이 Android와 웹 서비스(Gemini 포함) 전반에 쓰는 디자인 시스템입니다. 특히 최근 **Expressive** 버전은 딱딱한 기능주의를 벗어나 감성적 컬러, 큼직한 라운드 형태, 생동감 있는 스프링 모션을 강조합니다.
- **왜 세련되어 보이는지:** 사람의 시선이 머무는 핵심 조작부(검색창, 주 액션 버튼)에는 형태·명도 대비를 과감히 주고, 나머지는 넉넉한 여백과 부드러운 표면으로 정리해 피로감을 줄이기 때문입니다.
- **핵심 CSS/Tailwind 구현 팁 & 예시:**
  ```tsx
  <button className="rounded-full px-5 py-2.5 text-sm font-medium transition-transform active:scale-[0.98]">
    발행하기
  </button>
  ```
- **과용 시 주의점 (Anti-pattern):** 모든 버튼과 배지에 제각각 강한 색을 쓰면 산만해집니다. 핵심 CTA 1~2개에만 생동감을 집중해야 합니다.
- **`kdh-blog` 실제 적용 위치:** 상단 검색/필터 Pill 컨트롤, 우하단 `+` 플로팅 버튼(FAB), 본문과 조화를 이루는 카드 모서리 곡률.

---

## 2. Soft / Organic Minimalism (소프트 미니멀리즘)
- **영문/한글 명칭:** Soft / Organic Minimalism (소프트 · 오가닉 미니멀리즘)
- **쉬운 직관적 설명:** 기존 미니멀리즘이 차가운 직선·순백·칼각 그리드였다면, 소프트 미니멀리즘은 **넓은 여백·둥근 곡선·자연스러운 명암**을 사용해 인간적이고 편안한 분위기를 만듭니다.
- **왜 세련되어 보이는지:** 뾰족한 직각과 강한 경계선이 없기 때문에 화면을 오래 보고 있어도 눈의 긴장감이 적고, 콘텐츠 자체가 떠 있는 듯한 고급스러움이 납니다.
- **핵심 CSS/Tailwind 구현 팁 & 예시:**
  ```tsx
  <article className="rounded-3xl p-6 sm:p-7 leading-relaxed">...</article>
  ```
- **과용 시 주의점 (Anti-pattern):** 여백만 과도하게 늘리면 한 화면에 정보가 너무 적어 스크롤이 지루해질 수 있습니다. 카드 내부의 정보 밀도와 바깥 여백의 균형이 중요합니다.
- **`kdh-blog` 실제 적용 위치:** 자기소개 배너를 과감히 제거한 메인 타임라인, `rounded-3xl` 카드 여백, 넉넉한 섹션 간격.

---

## 3. Dark-First Obsidian Canvas & Ambient Radial Glow (옵시디언 캔버스 & 대기광)
- **영문/한글 명칭:** Dark-First Obsidian Canvas & Ambient Radial Glow
- **쉬운 직관적 설명:** 흑요석(Obsidian)처럼 깊은 초다크 배경(`#050608`~`#0A0C10`)을 기본 캔버스로 깔고, 그 위에 은은한 딥 블루·바이올렛 빛이 공기 중에 퍼지듯 `radial-gradient` 대기광을 얹는 기법입니다.
- **왜 세련되어 보이는지:** 단순 `#000000` 단색은 납작하고 죽어 보이지만, 아주 낮은 채도·투명도(`4~10%`)의 대기광이 깔리면 밤하늘이나 극장 조명처럼 **공간감과 깊이**가 생깁니다.
- **핵심 CSS/Tailwind 구현 팁 & 예시:**
  ```css
  background: radial-gradient(ellipse 75% 45% at 50% -10%, rgba(96, 165, 250, 0.14), transparent 70%),
              #050608;
  ```
- **과용 시 주의점 (Anti-pattern):** 대기광 불투명도를 높이면 글씨 대비가 떨어져 탁해집니다. 배경 광원은 5~14% 선의 저휘도로 억제해야 합니다.
- **`kdh-blog` 실제 적용 위치:** `body` 전역 다크 배경 및 상단 앰비언트 글로우 레이어.

---

## 4. Tonal Surface Layering (토널 서페이스 계층)
- **영문/한글 명칭:** Tonal Surface Layering (토널 서페이스 레이어링)
- **쉬운 직관적 설명:** 다크 모드에서는 검은 그림자(Drop Shadow)가 잘 보이지 않기 때문에, 그림자 대신 **표면의 밝기(명도) 단계를 조금씩 올려** 앞뒤 계층을 구분하는 방식입니다.
- **왜 세련되어 보이는지:** 인위적인 검정 테두리나 무거운 그림자 없이도 카드, 중첩된 인용 박스, 호버 상태가 자연스럽게 한 층 위로 떠 보입니다.
- **핵심 CSS/Tailwind 구현 팁 & 예시:**
  ```tsx
  {/* 캔버스(#050608) -> 카드(white/[0.035]) -> 중첩 출처 카드(white/[0.06]) */}
  <div className="bg-white/[0.035] border border-white/[0.08]">
    <div className="bg-white/[0.05] rounded-2xl p-4">출처 카드</div>
  </div>
  ```
- **과용 시 주의점 (Anti-pattern):** 계층이 4단계 이상 깊어지면 명도 차이를 구분하기 어렵습니다. 2~3단계의 명확한 톤 차이로 제한하세요.
- **`kdh-blog` 실제 적용 위치:** 타임라인 카드 위에 얹히는 YouTube · Twitter · GitHub 출처 카드 및 코드 블록 컨테이너.

---

## 5. Layered Dark Glass / Glassmorphism (레이어드 다크 글래스)
- **영문/한글 명칭:** Layered Dark Glass / Glassmorphism (다크 글래스모피즘)
- **쉬운 직관적 설명:** 반투명한 어두운 유리에 `backdrop-filter: blur(...)`를 적용해, 뒤쪽의 빛이나 도트 패턴이 어렴풋이 비쳐 보이게 만드는 재질감입니다.
- **왜 세련되어 보이는지:** 1px짜리 아주 얇은 반투명 테두리(`border-white/10`)와 블러가 만나면 물리적인 훈제 유리판(Smoked Glass)을 올려둔 듯한 입체감이 살아납니다.
- **핵심 CSS/Tailwind 구현 팁 & 예시:**
  ```tsx
  <div className="bg-white/[0.04] backdrop-blur-xl border border-white/[0.09] rounded-3xl">
    내용
  </div>
  ```
- **과용 시 주의점 (Anti-pattern):** 글씨가 많은 긴 본문에 과도한 투명도나 강한 배경 패턴이 비치면 가독성이 크게 떨어집니다. 또한 큰 영역에 `backdrop-blur`를 수십 개 중첩하면 모바일 스크롤 성능이 저하될 수 있습니다.
- **`kdh-blog` 실제 적용 위치:** 상단 스티키 헤더(`backdrop-blur-xl`), 타임라인 글래스 카드, 에디터 툴바 및 모달.

---

## 6. Prismatic / Iridescent Gradient Border (프리즘 · 이리데슨트 보더)
- **영문/한글 명칭:** Prismatic / Iridescent Gradient Border (프리즘 · 무지개빛 얇은 테두리)
- **쉬운 직관적 설명:** 레퍼런스 3번의 검색창과 카드 테두리처럼, 블루·시안·앰버·코랄·바이올렛이 스펙트럼처럼 이어지는 **1~1.5px짜리 극도로 얇은 그라디언트 보더**입니다.
- **왜 세련되어 보이는지:** 면 전체를 알록달록하게 칠하지 않고 **아주 가는 테두리 선에만** 프리즘 색상을 넣기 때문에, 절제된 흑백 화면 위에서 시선을 끄는 보석 같은 포인트가 됩니다.
- **핵심 CSS/Tailwind 구현 팁 & 예시:**
  ```css
  /* CSS mask-composite 기법으로 내부 배경을 유지한 채 그라디언트 보더만 1.25px 표현 */
  .prismatic-border::before {
    content: "";
    position: absolute;
    inset: 0;
    padding: 1.25px;
    border-radius: inherit;
    background: linear-gradient(115deg, #4285f4, #7dd3fc, #fbbf24, #f43f5e, #a855f7);
    -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    -webkit-mask-composite: xor;
    mask-composite: exclude;
    pointer-events: none;
  }
  ```
- **과용 시 주의점 (Anti-pattern):** 모든 카드에 항상 프리즘 테두리를 켜두면 어디가 중요한지 잃어버립니다. **검색창 포커스, 활성 탭, 호버된 카드**처럼 상태가 살아난 곳에만 켜는 것이 핵심입니다.
- **`kdh-blog` 실제 적용 위치:** 검색 Pill 바 포커스 링, 활성 출처 필터 Pill, 호버 시 은은하게 드러나는 카드/심볼 테두리.

---

## 7. Chromatic Dispersion / Chromatic Blur Glow (색수차 · 크로마틱 백라이트)
- **영문/한글 명칭:** Chromatic Dispersion / Chromatic Blur Glow (색수차 / 프리즘 백라이트)
- **쉬운 직관적 설명:** 레퍼런스 1·2번처럼 빛이 프리즘이나 렌즈를 통과할 때 RGB·시안·마젠타·앰버 등 여러 색으로 번지며 겹쳐 보이는 광학적 글로우 효과입니다.
- **왜 세련되어 보이는지:** 단색 네온 글로우는 촌스러워 보이기 쉽지만, 2~3개의 인접 색상이 블러 처리되어 뒤에서 비치면 실제 렌즈와 빛을 다루는 듯한 고급스러운 질감이 나옵니다.
- **핵심 CSS/Tailwind 구현 팁 & 예시:**
  ```tsx
  <div className="relative inline-flex items-center justify-center">
    <span className="absolute -inset-1.5 rounded-full bg-gradient-to-tr from-blue-500/40 via-purple-500/35 to-rose-500/40 blur-md" />
    <span className="relative z-10">아이콘</span>
  </div>
  ```
- **과용 시 주의점 (Anti-pattern):** 본문 텍스트나 버튼 글씨에 색수차 블러를 직접 주면 글자가 흐릿해져 눈이 피로합니다. 반드시 **아이콘 배후(Backlight)** 나 **배경 장식**에만 사용하세요.
- **`kdh-blog` 실제 적용 위치:** YouTube / X / GitHub / 일반 글 출처 심볼 배지 뒤쪽의 은은한 크로마틱 백라이트(Chromatic Halo).

---

## 8. Fluted / Ribbed / Reeded Glass (플루티드 · 옵티컬 글래스)
- **영문/한글 명칭:** Fluted / Ribbed / Reeded Glass (플루티드 / 세로 줄무늬 굴절 유리)
- **쉬운 직관적 설명:** 레퍼런스 4번 인물 사진 앞을 덮은 유리처럼, 일정한 간격의 세로 줄무늬(리브)가 있어 뒤의 이미지나 빛이 살짝 굴절·분절되어 보이는 인테리어 유리 질감입니다.
- **왜 세련되어 보이는지:** 정적인 이미지나 카드에 건축적·예술적인 "물성(Materiality)"을 더해, 평범한 AI 화면이 아니라 에디토리얼 매거진 같은 감도를 줍니다.
- **핵심 CSS/Tailwind 구현 팁 & 예시:**
  ```css
  .fluted-glass {
    background-image: repeating-linear-gradient(
      90deg,
      rgba(255, 255, 255, 0.06) 0px,
      rgba(255, 255, 255, 0.06) 2px,
      rgba(255, 255, 255, 0.01) 2px,
      rgba(255, 255, 255, 0.01) 10px
    );
    backdrop-filter: blur(8px);
  }
  ```
- **과용 시 주의점 (Anti-pattern):** 읽어야 하는 텍스트나 코드 블록 위에 얹으면 줄무늬 때문에 글씨가 찢어져 보입니다. **장식용 헤더 배너, 미디어 오버레이, 빈 카드 썸네일**에만 절제해서 씁니다.
- **`kdh-blog` 실제 적용 위치:** 장문 배지/상세 헤더 배경 포인트 및 미디어 카드 오버레이 디테일.

---

## 9. Luminous Dot-Matrix / Halftone Particle Wave (도트 매트릭스 · 파티클 웨이브)
- **영문/한글 명칭:** Luminous Dot-Matrix / Halftone Particle Wave (발광 도트 매트릭스 · 입자 파동)
- **쉬운 직관적 설명:** 레퍼런스 5번처럼 어두운 배경 위에서 작은 점(또는 `+` 격자 입자)들이 파도치듯 밝기와 크기가 변하며 물결 모양을 만드는 디지털 질감입니다.
- **왜 세련되어 보이는지:** 정적인 배경에 데이터·신호·지성이 흐르는 듯한 느낌을 주면서도, 굵은 선이나 복잡한 일러스트보다 훨씬 가볍고 공간이 막혀 보이지 않습니다.
- **핵심 CSS/Tailwind 구현 팁 & 예시:**
  ```tsx
  /* 정적 폴백 CSS 패턴 (실제 파동은 경량 Canvas로 저휘도 렌더링) */
  <div
    className="opacity-25 pointer-events-none"
    style={{
      backgroundImage: "radial-gradient(rgba(125, 211, 252, 0.45) 1px, transparent 1px)",
      backgroundSize: "14px 14px",
    }}
  />
  ```
- **과용 시 주의점 (Anti-pattern):** 점들이 너무 밝거나 빠르게 움직이면 글을 읽는 데 방해가 됩니다. 상단 헤더 뒤나 빈 화면(Empty state)에만 **낮은 불투명도(저휘도)** 로 깔고 `prefers-reduced-motion`을 꼭 존중해야 합니다.
- **`kdh-blog` 실제 적용 위치:** 화면 최상단 헤더 배후의 아이스 블루 도트 매트릭스 웨이브 (`DotMatrixBackdrop`).

---

## 10. Rim Light / Rim Glow (림 라이트 / 림 글로우)
- **영문/한글 명칭:** Rim Light / Rim Glow (가장자리 윤곽광)
- **쉬운 직관적 설명:** 레퍼런스 5번의 라운드 사각형 테두리가 아이스 블루로 빛나듯, 어두운 카드나 프레임의 **바깥 경계 또는 안쪽 엣지(특히 상단·하단 테두리)** 에만 은은하게 스며드는 빛입니다.
- **왜 세련되어 보이는지:** 카드 전체가 번쩍이지 않고 모서리 윤곽만 빛나기 때문에, 어두운 화면에서도 요소의 경계가 선명하고 유리판 두께감처럼 고급스럽게 잡힙니다.
- **핵심 CSS/Tailwind 구현 팁 & 예시:**
  ```css
  .rim-glow:hover {
    box-shadow:
      inset 0 1px 0 0 rgba(125, 211, 252, 0.35),
      0 0 28px -8px rgba(96, 165, 250, 0.35);
  }
  ```
- **과용 시 주의점 (Anti-pattern):** 글로우 반경(`blur-radius`)을 너무 넓고 진하게 주면 2010년대 네온사인처럼 보입니다. `inset 0 1px` 하이라이트와 약한 외부 확산광의 조합이 가장 정갈합니다.
- **`kdh-blog` 실제 적용 위치:** 타임라인 카드 호버 시 은은하게 켜지는 아이스 블루 림 글로우 및 검색바 테두리 광원.

---

## 11. Pill Geometry & Large Radius (필 지오메트리 & 라지 라디우스)
- **영문/한글 명칭:** Pill Geometry (`rounded-full`) & Large Radius (`20~28px`)
- **쉬운 직관적 설명:** 검색바·필터 칩·CTA 버튼은 완전히 둥근 알약 모양(Pill)으로, 콘텐츠 카드나 에디터 컨테이너는 넉넉하게 둥근 모서리(`rounded-2xl`~`rounded-3xl`)로 통일하는 도형 문법입니다.
- **왜 세련되어 보이는지:** 레퍼런스 3번의 `"Ask anything, @ for context"` 검색바와 우하단 원형 `+` 버튼처럼, **작은 조작부는 완전한 원/알약**, **큰 그릇은 부드러운 라운드 사각형**으로 역할을 나누면 시각적 리듬이 자연스럽게 정리됩니다.
- **핵심 CSS/Tailwind 구현 팁 & 예시:**
  ```tsx
  <input className="rounded-full px-5 py-2.5" placeholder="제목, 본문, 태그 검색..." />
  <section className="rounded-3xl p-6">카드</section>
  ```
- **과용 시 주의점 (Anti-pattern):** 길고 높이가 큰 멀티라인 카드에 `rounded-full`을 쓰면 양 끝이 기형적으로 깎입니다. `rounded-full`은 한 줄 높이의 Pill/버튼에만 사용하세요.
- **`kdh-blog` 실제 적용 위치:** 검색 Pill 바, 출처 필터 칩(`전체 / 글 / YouTube / Twitter / GitHub`), 태그 배지, 타임라인 카드.

---

## 12. Hairline Rail & Ring Node Timeline (헤어라인 레일 & 원형 링 노드)
- **영문/한글 명칭:** Hairline Rail (`1px`) & Circular Ring Node Timeline
- **쉬운 직관적 설명:** 레퍼런스 3번 좌측에 세로 선과 `1`, `2`, `3` 원형 링이 이어져 있는 것처럼, **1px 두께의 아주 가는 수직 선(Hairline Rail)** 위에 **빈 속 원형 노드(Ring Node)** 를 얹어 시간이나 단계의 흐름을 표현하는 구조입니다.
- **왜 세련되어 보이는지:** 두꺼운 선이나 꽉 찬 도트 대신 얇은 선과 속이 빈 링을 쓰면 정보의 위계를 무겁지 않게 잡아주며, 카드에 마우스를 올렸을 때 노드에 빛(Halo)이 들어오는 상호작용이 빛납니다.
- **핵심 CSS/Tailwind 구현 팁 & 예시:**
  ```tsx
  <div className="relative pl-8 border-l border-white/15">
    <span className="absolute -left-[7px] top-6 h-3.5 w-3.5 rounded-full border border-white/40 bg-[#050608] ring-4 ring-[#050608]" />
    <article>...</article>
  </div>
  ```
- **과용 시 주의점 (Anti-pattern):** 모바일의 좁은 화면(375px 이하)에서 좌측 레일 패딩을 너무 크게 잡으면 본문 카드 폭이 좁아집니다. 모바일에서는 레일 간격을 콤팩트하게 줄이는 반응형 설계가 필요합니다.
- **`kdh-blog` 실제 적용 위치:** 메인 타임라인 좌측의 세로 타임라인 레일, 날짜·출처 원형 링 노드 및 호버 헤일로.

---

## 13. Humanist Geometric Typography & Editorial Rhythm (휴머니스트 서체 & 에디토리얼 가독성)
- **영문/한글 명칭:** Humanist Geometric Sans + Monospace Metadata + Editorial Rhythm
- **쉬운 직관적 설명:** 차가운 기계적 폰트 대신 둥글고 읽기 편한 산세리프(`Pretendard Variable`)로 전 영역 본문·제목·UI를 쓰고, 날짜·URL·GitHub `owner/repo`·코드 같은 기술 정보는 고정폭 모노스페이스(`JetBrains Mono`)로 대비시키는 서체 전략입니다.
- **왜 세련되어 보이는지:** 서체의 역할 분담(읽는 글 vs 메타 정보)이 명확해지면, 별다른 장식 없이도 잡지(Editorial)나 개발자 아카이브 같은 정갈함이 살아납니다.
- **핵심 CSS/Tailwind 구현 팁 & 예시:**
  ```tsx
  <div className="font-mono text-xs tracking-tight text-zinc-400">vercel/next.js · ★ 125k</div>
  <div className="prose prose-invert max-w-2xl leading-[1.8]">본문</div>
  ```
- **과용 시 주의점 (Anti-pattern):** 한 화면에 장식 폰트를 3~4개 이상 섞거나, 한 줄 글자 수를 90자 이상으로 너무 넓히면 장문 읽기 피로도가 급증합니다. 본문 최대 폭(`max-w-2xl`~`max-w-3xl`) 제한이 필수입니다.
- **`kdh-blog` 실제 적용 위치:** 전역 필수 서체(`Pretendard Variable` + `JetBrains Mono`) 및 장문 상세 페이지(`prose` 타이포그래피).

---

## 14. Spring / Fluid Micro-Motion & Reduced Motion (스프링 · 플루이드 모션)
- **영문/한글 명칭:** Spring / Fluid Micro-Motion (`prefers-reduced-motion`)
- **쉬운 직관적 설명:** 요소가 0초 만에 뚝 나타나거나 등속도로 기계적으로 움직이는 대신, 실제 물리 스프링이나 부드러운 감속 곡선(`cubic-bezier`)을 따라 유기적으로 펼쳐지고 전환되는 미세 애니메이션입니다.
- **왜 세련되어 보이는지:** 클릭에 대한 즉각적인 생동감과 맥락 연속성(예: YouTube 카드가 아래로 부드럽게 열리며 플레이어가 등장)을 주기 때문입니다.
- **핵심 CSS/Tailwind 구현 팁 & 예시:**
  ```tsx
  <motion.div
    initial={{ opacity: 0, height: 0 }}
    animate={{ opacity: 1, height: "auto" }}
    exit={{ opacity: 0, height: 0 }}
    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
  >
    {/* YouTube iframe */}
  </motion.div>
  ```
- **과용 시 주의점 (Anti-pattern):** 모든 카드 리스트가 1초씩 느리게 등장하면 답답해집니다. `200~320ms` 내외의 짧은 리듬을 유지하고, 멀미나 저전력을 위해 `prefers-reduced-motion: reduce` 설정을 반드시 존중해야 합니다.
- **`kdh-blog` 실제 적용 위치:** YouTube 영상 펼치기/접기 아코디언, 필터 탭 활성 인디케이터, 타임라인 카드 등장 모션.

---

## 15. Editorial `@media print` Adaptation (다크 UI → 순백 문서형 PDF 전환)
- **영문/한글 명칭:** Print-Adapted Dark-to-Editorial Paper Layout (`@media print`)
- **쉬운 직관적 설명:** 화면에서는 다크 옵시디언 글래스 스타일을 유지하다가도, 사용자가 "PDF 저장"(`window.print()`)을 누르는 순간 **순백 종이 배경 + 짙은 먹색 글씨 + 불필요한 버튼 숨김 + 페이지 넘김 보호**가 자동 적용되는 반응형 인쇄 스타일입니다.
- **왜 세련되어 보이는지:** 다크 모드 사이트를 그대로 PDF로 인쇄하면 시커먼 배경에 잉크가 번지고 잘리지만, `@media print`를 정교하게 설계하면 한 권의 깔끔한 아티클 문서처럼 출력됩니다.
- **핵심 CSS/Tailwind 구현 팁 & 예시:**
  ```css
  @media print {
    html, body {
      background: #ffffff !important;
      color: #111827 !important;
    }
    pre, blockquote, img {
      break-inside: avoid;
    }
  }
  ```
- **과용 시 주의점 (Anti-pattern):** YouTube `iframe` 같은 동적 임베드는 인쇄 시 빈 사각형으로 나올 수 있으므로, 인쇄 전용 썸네일+제목+URL 링크 카드(`hidden print:flex`)로 대체해야 합니다.
- **`kdh-blog` 실제 적용 위치:** 글 상세 페이지(`/posts/[id]`)의 `PDF 저장` 버튼 및 `globals.css`의 `@media print` 규칙.

---

## 치트시트: AI나 디자이너에게 스타일을 요청할 때 쓰는 키워드 조합 공식

앞으로 새로운 웹 프로젝트나 컴포넌트를 만들 때, 아래 공식대로 프롬프트에 키워드를 조합해 적어주면 방금 보신 5장의 레퍼런스 같은 감도를 바로 끌어낼 수 있습니다:

### 공식 ①: 전체 분위기 세팅 (Gemini / DeepMind 감성)
> `"Dark-first obsidian canvas with subtle ambient radial glow, layered translucent dark glass cards (rounded-3xl, 1px hairline border), and Material 3 Expressive pill controls."`

### 공식 ②: 포인트 및 빛 질감 추가 (프리즘 + 도트 매트릭스)
> `"Keep the base monochrome and high-contrast, then add ultra-thin 1px prismatic iridescent gradient borders only on focused/active states, chromatic blur backlight behind icons, subtle ice-blue rim glow on hover, and a low-luminance dot-matrix wave backdrop."`

### 공식 ③: 에디토리얼·타임라인 구조화
> `"Left 1px hairline vertical timeline rail with circular ring nodes that illuminate on card hover, humanist sans typography paired with monospace metadata, and fluid spring micro-motion respecting prefers-reduced-motion."`
