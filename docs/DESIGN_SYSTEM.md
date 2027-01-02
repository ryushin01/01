# 디자인 시스템

토큰과 공용 UI는 `apps/web/src/shared/ui/`에 있습니다. 화면 레퍼런스(사용 허락을 받음)는 [references.md](references.md)에 있습니다.

## 토큰

- Chakra UI 3의 `createSystem`(`shared/ui/theme.ts`)에 시맨틱 색(`bg`, `bg.panel`, `fg`, `fg.muted`, `border`, `accent.*`, `focusRing`)을 두고, 컴포넌트는 원시 색(`space.900` 등)이 아니라 시맨틱 토큰을 씁니다.
- 기본은 쇼핑몰 테마(Window to Mars: 따뜻한 검정·크림 글자·화성 주황)이고, 이벤트(Astral Frontier)와 `/`는 `theme-palettes.ts`의 팔레트가 `data-theme`로 색 변수를 덮어씁니다. 경로가 테마를 정하므로(`themeForPath`) 서버 렌더에서도 첫 화면부터 맞는 색입니다.
- 어두운 화면이 기본이고 밝은 화면(`next-themes`)은 바뀐 강조색만 덮어씁니다.
- 관리(`/admin…`)는 밝은 화면을 골라도 늘 어두운 `admin` 테마입니다(`ThemeScope`가 `dark`를 켬). 내용은 모서리 꺾쇠가 있는 불투명한 판(`Panel`, `HudFrame`)에 담고, 행성(`hero-planet`)과 행성 지도(`planet-map`)는 화면을 그린 뒤 따로 받습니다.
- 값을 고르는 반원 다이얼은 `Dial` 하나로 만듭니다(사진 벽의 다이얼과 같은 모양, 붉은 바늘이 고른 값).
- 글꼴은 `next/font/local`로 저장소 안 파일을 씁니다: Chakra Petch(영문)+구름 산스(한글)(쇼핑몰·인트로·메인), Albert Sans(영문)+Wanted Sans(한글)(관리, `AdminShell`에서만), Oxanium(이벤트 HUD).
- 홈(`_pages/home`)은 LokAI 구성을 따르는 자체 CSS 모듈(`*.module.css`)을 쓰며 Stylelint가 검사합니다.

## 공용 컴포넌트(`shared/ui`)

`UiProvider`(Chakra + 테마 + Emotion), `ThemeScope`(경로별 테마 범위), `Logo`, `HudFrame`(꺾쇠 HUD 틀), `SkipLink`(본문 바로가기), `LoadingStatus`(브라우저에서 데이터를 읽는 동안의 안내). 상품 카드·가격표·상품 그림은 `entities/product`에 있습니다. 한 화면에서만 쓰는 UI는 그 페이지 슬라이스에 둡니다.

## 움직임

- 메인(`_pages/home`)의 등장·스크롤 연출은 Web Animations(`motion-kit.ts`)와 CSS로 직접 구현합니다. 감속 곡선은 `EASE`(power1~4, sine) 다섯 가지입니다.
- 3D(인트로·이벤트 행성)는 three.js이고, 캔버스 위의 조작 요소는 HTML입니다.
- 화면 전환(`<ViewTransition name>`)은 "누른 것이 다음 화면의 주인공이 되는" 세 곳에만 씁니다: 상품 카드 → 상세 그림, 메인 카테고리 카드 제목 → 카테고리 제목, 이벤트 행성 목록 제목 → 할인 배너 제목. 모두 기본 전환(자리·크기 잇기)이고 따로 꾸미지 않습니다. 같은 전환 이름이 한 화면에 두 번 나오면 브라우저가 전환을 건너뛰므로, 같은 상품이 두 번 나올 수 있는 곳은 `ProductCard`의 `morph={false}`로 끕니다.
- "동작 줄이기"에서는 CSS 전환·애니메이션(전역 `_motionReduce`), 화면 전환(`::view-transition-*`), 3D 회전, 인트로, 타자 연출을 끄거나 완성된 모습으로 보여 줍니다. 스크롤에 묶인 가로 이동과 카드 쌓기는 남깁니다(스크롤한 만큼만 움직임).

## 접근성 기준(WCAG 2.2·KWCAG 2.2)

- 네이티브 요소(`<button type="button">`, `<a href>`)를 먼저 쓰고, 텍스트 대비 4.5:1 이상을 axe(어두운·밝은 화면)로 검사합니다.
- `*:focus-visible`에 2px 외곽선(`focusRing`)을 둡니다. 조작 크기는 24px 이상, 주요 버튼은 44px.
- 입력칸은 레이블과 `aria-invalid`·`aria-describedby`를 연결하고 오류 요약은 `role="alert"`, 바뀌는 안내는 `role="status"`입니다.
- "동작 줄이기"를 켜면 CSS 전환·애니메이션과 3D·인트로 연출을 멈추거나 건너뜁니다(위 "움직임").
- 마우스를 올리면 뜨는 내용(이벤트 행성의 정보 카드)은 초점으로도 뜨고 `Escape`로 닫힙니다.
- 3D 캔버스는 장식으로 숨기고 같은 기능을 버튼·링크·목록으로 둡니다.

## 비동기 UI 상태

로딩은 `aria-busy`, 오류는 `app/(site)/error.tsx`·`not-found.tsx`, 빈 상태는 화면마다 안내 문구를 둡니다. 모든 문구는 `shared/i18n/messages/ko.ts`(기준)와 `en.ts`에 함께 넣습니다.
