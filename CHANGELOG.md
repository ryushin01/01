# 버전 기록

이 문서는 [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/)를 따르고, 버전은 [Semantic Versioning](https://semver.org/lang/ko/)을 따릅니다.

## 1.10.1 - 2026-12-08

### 변경

- CI·배포 워크플로의 GitHub Actions 주 버전을 올림: `actions/checkout` v4 → v7, `actions/cache` v4 → v6, `actions/upload-artifact` v4 → v7, `actions/download-artifact` v4 → v8(Node.js 24 런타임). Dependabot PR #27~#30을 대신함
- 각 버전의 호환성 변경(러너 2.327.1 이상, ID로 받을 때의 경로, 해시 불일치 오류)은 GitHub 호스팅 러너·이름으로 받는 이 저장소에 영향이 없음

## 1.10.0 - 2026-12-08

### 추가

- 관리 화면 상품 재고 편집: 상품 표의 재고 칸에서 바로 고치고 저장(0~9999 정수). 고친 재고는 상품 상세의 재고 표시(0이면 "품절")·담기 버튼과 주문의 재고 확인(`placeOrder`)에 반영됨
- 서버 모드: 새 표 `product_stock`(slug, stock, updated_at, 마이그레이션 `0001`)에 고친 값만 둠(없는 상품은 코드의 재고). 서버 액션 `updateStock`은 관리자 확인 → 입력 확인 → upsert
- 공개 데모: 브라우저 데모 DB에 `stock` 칸(slug → 개수)을 더함. 이 칸이 없던 저장값도 그대로 읽힘(기본값 빈 객체). 상품 상세는 미리 만든 화면이라 브라우저가 데모 DB의 값으로 덮어씀
- 테스트: 입력 확인·데모 액션(관리자만, 없는 상품 거절), 고친 재고로 주문 재고 확인, 관리 E2E에 재고 0 → 상세 "품절"·담기 잠김
- 관리 화면 집계 기간: 대시보드·주문 목록에서 7·30·90일을 고름(주소 `?days=`, 기본 30일). 지표·차트 제목이 고른 기간으로 바뀌고, 일별 매출 차트도 그 기간의 날짜를 모두 보여 줌(전에는 14일 고정)
- 주문 CSV 내려받기: 주문 목록 화면의 "CSV로 내려받기"가 지금 기간의 주문(번호·날짜·고객·금액·상태)을 브라우저 안에서 CSV 파일로 만듦. 엑셀에서 한글이 깨지지 않게 BOM을 붙이고, `=`·`+`·`-`·`@`로 시작하는 칸은 수식으로 읽히지 않게 막음(수식 주입)
- 테스트: 기간·CSV 단위 테스트, 관리 E2E에 기간 바꾸기·CSV 내려받기 단계

## 1.9.0 - 2026-12-08

### 추가

- 주문 취소·교환 반품 신청: 주문 상세에서 결제 완료·상품 준비 중인 주문은 "주문 취소", 배송 완료된 주문은 "교환·반품 신청"(새 상태 `returning`, 관리자가 상태 선택으로 처리). 잘못 누르지 않게 한 번 더 묻고, 결과는 `role="status"`(실패는 `role="alert"`)로 알림
- 서버 액션 `requestOrderChange`(서버 모드)와 같은 이름의 `request-change.demo.ts`(공개 데모)가 같은 규칙(`_pages/order-detail/model/change.ts`)으로 로그인·주인·상태를 다시 확인. 서버는 상태 조건을 함께 걸어 그 사이 관리자가 바꾼 주문은 건드리지 않음
- 테스트: 규칙 단위 테스트, 데모 구현 테스트(남의 주문·상태에 맞지 않는 변경 거절), 구매 흐름 E2E에 주문 취소 단계

### 변경

- 번들 예산(클라이언트 JS)을 665 → 680 kB로 올림(사용자 결정). 1.7.0~1.9.0의 기능을 더하며 한 화면 전용 코드를 페이지 슬라이스로 옮기는 등 먼저 줄인 뒤에도 665.36 kB가 되었음. 이 수치에는 옛 브라우저만 받는 Next.js `noModule` 폴리필(약 35 kB)도 들어 있음

## 1.8.0 - 2026-12-08

### 추가

- 화면 전환을 두 곳 더 이음(상품 그림과 같은 `<ViewTransition name share default="none">` 방식): 메인의 카테고리 카드 제목 → 카테고리 화면 제목(h1), 이벤트 화면의 행성 목록 제목 → 할인 목록 배너 제목(h1). 전환 이름은 `categoryTitleTransitionName`·`dealTitleTransitionName`. 지원하지 않는 브라우저와 "동작 줄이기"에서는 바로 바뀜. 빌드한 화면에서 두 짝이 실제로 잡히는 것을 확인함(화면 밖 요소는 React가 잇지 않음)

## 1.7.0 - 2026-12-08

### 추가

- 상품 검색 화면 `/shop/search?q=…`: 이름·설명·소재(한국어·영어), 카테고리 이름, 스타일에서 찾고, 낱말을 여럿 넣으면 모두 든 상품만 보여 줌. 상품 목록이 코드에 있어 서버 없이 브라우저에서 찾음(공개 데모·오프라인에서도 됨). 머리글에 검색 아이콘 링크
- 카테고리 목록의 가격대(10만 원 미만·10만~30만 원·30만 원 이상)·스타일 거르기. 정렬처럼 주소(`?price=…&style=…`)로 상태를 나타내 새로 고침·공유·뒤로 가기가 그대로 됨. 개수 안내는 `role="status"`
- 찜: 상품 카드와 상세의 하트 버튼(`aria-pressed`), 찜 목록 화면 `/shop/wishlist`, 머리글 링크. 브라우저 저장소 `01-wishlist`에만 둠(로그인 불필요)
- 최근 본 상품: 상품 상세에 최근 본 상품 4개(브라우저 저장소 `01-recent`, 8개까지)
- 테스트: 검색·거르기 단위 테스트, 저장소 스토어·찜 버튼 테스트, "상품 찾기" E2E, 새 화면 axe 검사

### 변경

- 상품 카드(`ProductCard`)에 그림 위에 겹칠 조작 요소 자리(`action`)를 둠. 카드 전체가 링크라 버튼을 링크 밖에 두고 위치만 겹침
- 카테고리 목록의 상품 격자를 `widgets/product-grid`로 묶어 검색·찜 화면과 함께 씀
- 번들: 새 기능은 한 화면에서만 쓰는 코드를 그 페이지 슬라이스에(`_pages/category/model/filter.ts`, `_pages/search/model/search.ts`), 저장소 스토어는 별도 입구(`@/shared/lib/storage`)에 두어 다른 화면 번들에 딸려 가지 않게 함. 클라이언트 JS 664.81 / 665 kB

## 1.6.4 - 2026-12-08

### 수정

- 주문을 받는 쪽이 재고를 확인하지 않던 것. 품절 상품은 화면에서만 담기를 막고 있어, 화면을 거치지 않은 요청은 재고보다 많이 주문할 수 있었음. `placeOrder`(서버 액션과 공개 데모의 `place-order.demo.ts` 모두)가 결제를 시도하기 전에 상품별 수량 합계를 재고와 비교하고(`_pages/checkout/model/stock.ts`의 `shortOfStock`, 같은 상품이 여러 줄로 나뉘어 와도 합침) 넘으면 `{ ok: false, error: "stock" }`을 돌려줌. 결제 화면은 "재고보다 많이 담은 상품이 있습니다" 안내를 보여 줌(테스트 추가)

## 1.6.3 - 2026-12-08

### 변경

- 의존성 묶음 갱신(Dependabot #31과 같은 변경): next 16.5.0, next-intl 4.16.3, recharts 3.11.3, better-auth 1.7.29, @electric-sql/pglite 0.6.1, @hookform/resolvers 7.0.10, mqtt 5.17.0, ws 8.23.1, @biomejs/biome 2.6.10, @playwright/test 1.65.2, @axe-core/playwright 4.14.1, @next/bundle-analyzer 16.5.0, @testing-library/user-event 14.6.14, @types/node 26.6.11, @types/react 19.3.3
- 검사 스키마를 `zod`에서 같은 패키지의 가벼운 진입점 `zod/mini`로 옮김(웹 `src`와 `packages/catalog`·`packages/consult` 14개 파일). 의존성 갱신만으로 클라이언트 JS가 665.37 kB가 되어 예산(665 kB)을 넘었고, `zod/mini`로 옮겨 656.56 kB로 줄임(갱신 전 660.94 kB). 검사 규칙과 오류 문구 키는 그대로이고 문법만 바뀜: `z.string().min(2)` → `z.string().check(z.minLength(2))`, `.optional()` → `z.optional(…)`, `.extend()` → `z.extend(…)`, `.superRefine()` → `.check((context) => …)`. 실시간 서버의 환경 변수 스키마와 E2E는 브라우저에 실리지 않아 `zod` 그대로

## 1.6.2 - 2026-12-08

### 수정

- 첫 방문 인트로가 보이자마자 누른 `Escape`가 무시되던 것. 인트로는 서버가 그린 HTML로 먼저 보이는데 키보드 리스너는 React가 붙은 뒤에야 걸려, 느린 기기·네트워크에서는 그 사이에 누른 키가 사라졌음(CI의 느린 러너에서 "인트로에서 Escape로 건너뛴다" E2E가 실패해 드러남). 첫 그림 전에 도는 판별 스크립트(`INTRO_BOOT_SCRIPT`)가 `Escape`를 먼저 받아 인트로를 숨기고, React는 붙은 뒤 "이미 끝남"으로 처리함(고치기 전에 실패하는 테스트 추가)
- 스타일 추천 설문의 기본 예산(30만 원 이하)이 추천에는 쓰이는데 화면에는 골라져 보이지 않던 것. 폼의 기본값이 숫자라 라디오 값(글자)과 맞지 않았음. 기본값을 글자로 주어 처음부터 골라져 보이게 함(고치기 전에 실패하는 테스트 추가)

### 추가

- 문서: `docs/sequence-diagrams.md`(인트로 → 메인, 주문(서버 모드·공개 데모), 상담 연결과 대체 경로, 선글라스 가상 착용, 상품 그림 전환, 빌드·배포의 시퀀스 다이어그램), `docs/adr/003-react-19-effect-patterns.md`(이펙트를 쓰는 방식의 결정 기록)
- README 스크린샷을 다시 찍는 스크립트 `apps/web/scripts/screenshots.ts`(`bun run --filter @01/web screenshots`)

### 변경

- README 핵심 화면 11장을 지금 화면(화면별 글꼴, 데모 안내, 가상 착용 버튼)으로 다시 찍고 스타일 추천 화면을 더함
- 문서 검수(코드·설정·운영 주소와 대조해 낡은 사실을 고침)
  - `README.md`: "서버 메모리의 PGlite 시드" 설명을 브라우저 데모 DB로, 저장소에 없는 글꼴(Space Grotesk·Inter) 문구 삭제, 가상 착용·화면 전환·React 19.3 추가, 문서 표에 시퀀스 다이어그램·변경 기록·레퍼런스·AGENTS, 깨진 출처 표 줄 수정, "v1.0.0" 고정 표기 삭제
  - `SECURITY.md`: `Permissions-Policy`가 카메라를 끈다는 설명을 `camera=(self)`로, 보안 헤더를 붙이는 곳(공개 데모는 `out/_headers`)과 공개 데모의 인증·카메라 처리 추가
  - `ROADMAP.md`: 1.3.0에 멈춘 이력을 1.6.1까지, 없는 파일 이름(`.size-limit.json` → `.size-limit.js`), 다음 후보와 하지 않는 것
  - `docs/development.md`: 준비 절, React 최신 API 표, 주석 규칙(Turbopack 청크·글꼴 부분 집합 주의), 스크린샷 절, 문서만 바뀐 PR의 CI 동작
  - `docs/ARCHITECTURE.md`·`DESIGN_SYSTEM.md`: 3D 화면 구조(캔버스 + 겹친 HTML), 이펙트 방식, 화면 전환, 움직임 절
  - `docs/API.md`·`INTEGRATION.md`: 공개 데모 구현과 서버 구현의 차이, 실시간 서버 `GET /health`, 배포 연동, 얼굴 인식 모델
  - `DEPLOYMENT.md`·`docs/RUNBOOK.md`: 되돌리기 절, 릴리스 뒤 백업, 배포 직후 검사 주의, 자주 만나는 상황 6가지
  - `docs/adr/001`: "이후 변경" 메모(공개 데모 이전, ADR-003)
  - `AGENTS.md`: React 19.3 방식, three.js 도우미, 화면 전환, 주석 규칙, 스크린샷·시퀀스 다이어그램 갱신(95줄)

## 1.6.1 - 2026-12-08

### 변경

- 소스 256개 파일에 줄별 설명 주석을 달고 기존 주석을 같은 눈높이로 다시 씀(코드는 그대로). 신입 프론트엔드 개발자가 읽을 수 있게 파일 머리말에 "이 파일이 무엇이고 왜 있는지"를, 줄마다 "왜 그렇게 하는지"(접근성·성능·보안·겪었던 함정)와 문법(zod, 구별된 유니온, 타입 가드, `useEffectEvent`, ref 콜백, `useSyncExternalStore`, Server Action, three.js·셰이더 기초)을 적음
  - 범위: 웹 `src/` 전체(화면·기능·엔티티·공용, CSS 모듈 3개 포함), 패키지 둘, 실시간 서버, 단위 테스트·E2E, 스크립트, 도구 설정. 빌드·배포 설정(`next.config.ts`, `scripts/build.ts`, 워크플로)은 건드리지 않음
  - 확인: 256개 파일 모두 주석을 뺀 변환 결과가 이전과 같음. 빌드한 정적 자산(`out/_next/static`)은 청크 하나만 다름: 상담 화면이 Socket.IO·MQTT 라이브러리를 나중에 받는 데 쓰는 조각(320바이트)이 따로 떨어짐. Turbopack이 청크를 나눌 때 주석을 포함한 원본 크기를 보기 때문이며(`_pages/consult/model`의 두 파일), 실행되는 코드는 같고 클라이언트 JS 합계는 660.84 → 660.92 kB(예산 665 kB)

## 1.6.0 - 2026-12-08

### 추가

- 상품 카드를 눌러 상세로 가면 상품 그림이 카드 자리에서 커지며 이어짐(React 19.3 `<ViewTransition>`의 공유 요소 전환). 카드와 상세 그림이 같은 전환 이름(`productImageTransitionName`)을 쓰고, "동작 줄이기"에서는 움직이지 않음. 전환을 지원하지 않는 브라우저는 지금처럼 바로 바뀜
- 공용 훅 `useMediaQuery`(`shared/lib`, `useSyncExternalStore`)와 three.js 무대 도우미 `fitToCanvas`·`toCanvasPoint`·`disposeStage`(`shared/lib/three`)

### 변경

- 최신 React API로 정리(화면·동작은 그대로)
  - `useEffectEvent`: 인트로의 자동 넘김·Escape, 상담의 데모 대화, 메인 상담 창의 타자 완료 알림, 쇼핑몰 지도·이벤트 행성의 그리기 루프가 최신 값을 읽는 창구. `useCallback`으로 함수를 고정하거나 렌더 중에 ref에 값을 베끼던 코드를 없앰
  - ref 콜백의 정리 함수: 메인의 격자 조각(`GridHover`), 따라다니는 커서(`HomeCursor`), 상담 창 끌기·크기 조절(`HeroChat`)을 `useRef` + `useEffect` 대신 요소 옆의 함수 하나로
  - `AbortController`: 리스너를 신호 하나에 묶어 한 번에 뗌(인트로, 메인 연출, 쇼핑몰 지도, 커서, 상담 창)
- 쇼핑몰 행성·지형 지도·이벤트 행성의 같은 코드(캔버스 크기 맞추기, 3D 좌표 → 화면 좌표)를 공용 도우미로 모음. `useReducedMotion`은 `useMediaQuery` 위에 올리고 메인 상담 창·커서의 같은 코드도 이것으로 바꿈
- 성능: 메인 격자 조각은 마우스가 움직일 때마다 조각 전부(화면 크기에 따라 수천 개)의 거리를 재던 것을 칸 좌표 계산으로 바꾸고, 꺼질 조각도 켜진 것만 확인. 이벤트 행성은 프레임마다 행성별로 새 유니폼 객체를 만들지 않음. 메인 상담 창은 렌더마다 대화 타이머를 다시 걸지 않음
- 3D 화면을 떠날 때 렌더러뿐 아니라 장면의 도형·재질도 GPU에서 내림(화면을 오갈 때 메모리가 쌓이지 않게)

### 수정

- 넓은 화면에서 "동작 줄이기"를 켜면 메인 왼쪽 위 모서리에 커서 조각(흰 사각형)이 남아 보이던 것. 커서를 쓰는 조건일 때만 요소를 그림(고치기 전에 실패하는 테스트 추가)
- 렌더 중에 ref 값을 바꾸던 곳 세 군데(`useRequiredUser`, `useConsult`, `EventPlanets`)를 이펙트·Effect Event로 옮김

## 1.5.6 - 2026-12-07

### 변경

- 폰트 처방전 10차: 관리(`/admin`) 한글을 엘리스 디지털배움체에서 Wanted Sans(Wanted Lab, SIL OFL 1.1, 눈누 1269)로 바꿈. 한글 완성형과 소스에 쓰인 글자만 남긴 가변 부분 집합(약 311KB, 이름표 "Zero One Admin Sans", `apps/web/scripts/fonts/build-wanted.py`)이며 영문·숫자는 Albert Sans 유지. 부분 집합에 없는 드문 글자는 운영체제 고딕으로 이어짐
- 제거: 안 쓰는 엘리스 디지털배움체 파일(약 720KB). 푸터 글꼴 문구 갱신

## 1.5.5 - 2026-12-07

### 변경

- 첫 방문 메인 화면(한·영)의 행성 표현을 카테고리 표현으로 바꿈: "여섯 개의 행성" → "여섯 개의 카테고리", "행성 지도로 탐색" → "지도로 카테고리 탐색", "행성마다 다른 할인" → "카테고리마다 다른 할인". 이벤트·쇼핑몰 행성 지도 화면의 문구는 그대로

## 1.5.4 - 2026-12-06

### 수정

- 관리(`/admin`) 한글 글꼴 KoddiUD 온고딕 적용을 보류함. 눈누 라이선스 요약에 "폰트 파일의 수정·복제·배포 및 유료 판매 모두 금지"가 있어 저장소에 파일을 두고 배포하는 것이 허용되는지 불분명했음. 파일을 지우고 관리 한글은 엘리스 디지털배움체(OFL)로 둠(영문은 Albert Sans 유지)
- 번들 예산: `글꼴·정적 미디어 전체` 한도를 5.2MB → 2.3MB(원래 1.7MB, 한글 글꼴이 엘리스 + 구름 산스 둘이라 최소만 올림)로 되돌림(KoddiUD 제거)

## 1.5.3 - 2026-12-06

### 변경

- 화면별 폰트 적용: 쇼핑몰·인트로·메인은 영문·숫자 Chakra Petch(라틴 부분 집합, 400–700) + 한글 구름 산스(400·700)로, 관리(`/admin`)는 영문·숫자 Albert Sans(가변) + 한글 KoddiUD 온고딕(400·700, 폰트 파일 수정 금지라 눈누 웹폰트 파일 그대로)으로 바꿈. 영문 글꼴이 라틴 글자만 가지므로 글꼴 스택 순서로 한글은 한글 글꼴이 맡음. 관리 글꼴은 `AdminShell`에서만 켜서 다른 화면에는 번지지 않음
- 안 쓰게 된 Maven Pro·엘리스 디지털배움체·Space Grotesk·Inter 파일과 `@font-face`를 지움(Oxanium은 이벤트 행성 지도 HUD가 계속 씀). OG 이미지 생성 스크립트(`make-brand.ts`)도 새 글꼴 파일을 쓰도록 맞춤(이미지는 다시 만들지 않음)
- 번들 예산: KoddiUD 온고딕 두 파일(약 3.3MB)이 관리 화면에서만 내려받히지만 정적 미디어 합계에 잡혀 `글꼴·정적 미디어 전체` 한도를 올림(관리 외 화면은 영향 없음)

## 1.5.2 - 2026-12-06

### 수정

- CI: 문서(`.md`·`docs/`·`LICENSE`)만 바뀐 PR에서는 워크플로 전체가 건너뛰어져 main 보호의 필수 검사(`Lint · Format · Typecheck · Test`)가 결과를 내지 못해 병합이 막혔음. PR은 항상 CI를 돌리고, 문서만 바뀐 경우 `static` 잡이 검사 단계를 건너뛴 채 성공으로 끝나게 함(push는 그대로 문서만이면 건너뜀)

## 1.5.1 - 2026-12-06

### 변경

- 배포 자동화: `main`에 병합되면 `.github/workflows/deploy.yml`이 `bun run deploy`로 Cloudflare Pages(`01-shop-ryushin01`)에 올림. 저장소 시크릿 `CLOUDFLARE_API_TOKEN`·`CLOUDFLARE_ACCOUNT_ID`를 쓰고, 없으면 건너뜀. 이 Mac에서 `bun run deploy`로 올리는 방법도 그대로 둠
- 배포 문서(AGENTS·DEPLOYMENT·RUNBOOK)를 자동 배포 기준으로 고침

## 1.5.0 - 2026-12-06

### 추가

- 공개 데모를 서버 없는 정적 사이트로: 데모 모드(`NEXT_PUBLIC_DEMO`가 비었거나 `1`)의 `bun run build`가 Next.js 정적 내보내기를 한국어판(`/`)·영어판(`/en`) 두 번 돌려 `apps/web/out/`에 합치고, Cloudflare Pages가 읽는 `_headers`(서버 모드와 같은 보안 헤더, `Permissions-Policy: camera=(self)` 포함)·`_redirects`(주문 번호 주소)를 씀(`scripts/build.ts`)
- 새 운영 주소 https://01-shop-ryushin01.pages.dev (Cloudflare Pages 프로젝트 `01-shop-ryushin01`). 배포 명령 `bun run deploy`(이 Mac, wrangler OAuth), 정적 결과 미리 보기 `bun run preview`(`scripts/serve-static.ts`: Pages처럼 확장자 없는 주소·`_headers`·`_redirects`·404)
- 브라우저 데모 DB(`shared/demo`): Valtio + localStorage(`01-demo-db`·`01-demo-session`, zod 검증)에 서버와 같은 시드(데모 계정 2개, 가상 손님 10명, 지난 30일 주문 72건)를 두고 가입·로그인·주문·주문 상태 변경을 저장. 새로 고쳐도 남고, 데모 안내 띠의 "데모 데이터 초기화" 버튼으로 처음 상태(장바구니 포함)로 되돌림
- 서버 액션과 Better Auth 클라이언트마다 같은 이름의 데모 구현(`*.demo.ts`): 주문(`place-order`, 서버와 같은 순서로 세션 확인·재검증·금액 재계산·시험 결제), 주문 상태 변경(관리자만), 데모 입장, 언어 바꾸기(같은 화면의 다른 언어판으로 이동), 가입·로그인·로그아웃(비밀번호는 SHA-256 해시로만 저장)
- ADR-002(공개 데모를 정적 사이트로), 보안 헤더 한 곳 정의(`shared/config/security-headers.ts`)
- 테스트: 데모/서버 경계(서버 액션마다 `.demo` 짝, 라우트 핸들러는 `route.server.ts`, 두 모드의 `next.config.ts`), 데모 DB·시드·초기화·다른 탭 동기화, 데모 인증·주문·상태 변경·데모 입장·언어 주소, 브라우저 주문 조회, 보안 헤더·`_headers`. E2E: 언어 판 오가기, 데모 데이터가 새로 고쳐도 남고 초기화되는지·주문 상세를 주소로 바로 열기, 데모 가입 → 로그아웃 → 다시 로그인, 관리자 상태 변경이 새로 고쳐도 남는지

### 변경

- 데모/서버 분기: 데모 빌드가 `*.demo.ts(x)`를 먼저 고르고(`turbopack.resolveExtensions`, 분석용 webpack도), 서버 모드만 `route.server.ts`를 라우트로 침(`pageExtensions`). 세션·DB를 읽던 화면(머리글 로그인 부분, 로그인·가입, 결제, 주문·주문 상세, 관리 3개)은 같은 화면 컴포넌트를 서버 데이터와 브라우저 데모 데이터로 함께 그림. `NEXT_PUBLIC_DEMO=0`이면 지금까지처럼 Better Auth + PGlite 서버로 빌드하고 동작함
- 정적 내보내기에 맞춤: 상품·카테고리·이벤트 할인·주문 상세(자리 `/orders/_`)는 데모에서만 `generateStaticParams`, 카테고리 정렬(`?sort=`)·할인 쪽(`?page=`)은 데모에서 브라우저가 읽음(미리 만든 HTML은 기본 정렬·1쪽), `robots`·`sitemap`·`manifest`는 빌드 때 한 번 만듦, 언어는 데모에서 빌드마다 하나(`DEMO_LOCALE`)
- E2E·Lighthouse·번들 예산이 정적 결과물(`out/`)을 대상으로 돌고, CI는 서버 모드 빌드도 확인한 뒤 `out/`을 아티팩트로 넘김. 기준(커버리지·번들 665 kB/145 kB/1.7 MB·Lighthouse·3D 성능)은 그대로
- 데모 안내 문구(데이터는 이 브라우저에만 저장), OG·트위터 이미지의 주소 글자, README·AGENTS.md·DEPLOYMENT.md·docs(ARCHITECTURE·RUNBOOK·INTEGRATION·API·development)의 배포·데모 설명

### 제거

- Vercel 배포 설정(`apps/web/vercel.json`)과 옛 주소 `01-ryushin01.vercel.app`(2026-12-06 Vercel 팀이 무료 사용량 초과로 일시 중지되어 옮김)
- 서버리스 데모용 우회: 주문 쿠키(`zo_demo_orders`, `shared/db/demo-orders.ts`·`entities/order/api/demo-cookie.ts`), 인스턴스마다 사용자 행 채우기(`ensureUserRow`), 메모리 PGlite 데모 시드(`shared/db/seed.ts`, 브라우저 시드로 옮김)와 관련 테스트

## 1.4.0 - 2026-12-06

### 추가

- 선글라스 가상 착용: 선글라스 상품 화면의 "카메라 켜고 써 보기"를 누르면 그때만 카메라 권한을 묻고, TensorFlow.js + BlazeFace로 두 눈 위치를 찾아 그 상품의 모양(사각·고양이 눈·둥근·방패·직사각·타원)·테 색·렌즈 색·금속 장식으로 그린 선글라스를 거울 화면에 씌움. 영상은 브라우저 안에서만 처리하고 보내거나 저장하지 않으며, 준비·얼굴 찾는 중·씌움·권한 거부·오류를 `role="status"`로 알림
- BlazeFace 모델(Google, Apache-2.0, 약 400KB)을 `apps/web/public/models/blazeface/`에 넣어 오프라인에서도 됨
- 테스트: 안경 자리·크기·모양별 그리기 단위 테스트, 착용 컴포넌트(버튼 전 카메라 안 켬·켜고 끄기·권한 거부·모델 실패), E2E(가짜 카메라로 저장소 안 모델을 불러와 얼굴 찾기 단계까지, 버튼 전 모델 안 받음, 외부 요청 0, axe, 다른 상품엔 버튼 없음)

### 변경

- `Permissions-Policy`의 카메라를 `camera=()` → `camera=(self)`로(같은 출처에서만 허용, 마이크·위치는 그대로 막음)
- 번들 예산을 `.size-limit.js`로 바꿔, 버튼을 누른 뒤에만 받는 가상 착용 조각(TensorFlow.js·BlazeFace, 잰 값 142.86 kB)을 전체 예산(665 kB)에서 빼고 새 예산 145 kB로 따로 잼. 전체 예산은 그대로(652.78 → 653.72 kB)
- Biome 검사에서 받아 온 모델 파일 폴더(`public/models`) 제외

## 1.3.1 - 2026-12-05

### 추가

- 커밋 전 검사: Husky + lint-staged가 바뀐 파일에 Biome(`biome check --write`)와 Stylelint(CSS)를 돌림(`prepare` 스크립트, `.git`이 없는 환경에서도 실패하지 않음)
- Stylelint(`stylelint-config-standard`): `bun run lint:css`, `bun run check static`에 포함. 기존 CSS 모듈의 위반(색 표기·미디어 쿼리 범위 표기·선택자 순서·중복 선택자·deprecated `clip`)을 고침
- 번들 분석: `@next/bundle-analyzer`를 `ANALYZE=true`일 때만 켬(`bun run analyze`, webpack 빌드, 결과 `apps/web/.next/analyze/`). 평소 빌드는 그대로
- 문서: `SECURITY.md`(Security 탭 비공개 제보), `ROADMAP.md`, `DEPLOYMENT.md`, `docs/ARCHITECTURE.md`·`API.md`·`INTEGRATION.md`·`DESIGN_SYSTEM.md`·`RUNBOOK.md`, `docs/adr/001`, PR 템플릿

### 변경

- README 화면 표에 COURT ZERO 인트로와 새 메인 스크린샷, CI 배지를 `main` 기준으로, `docs/references.md`·`docs/development.md`·`AGENTS.md`의 옛 지구 인트로(Language Explorer) 설명을 지금 인트로·메인에 맞게 고침

### 제거

- 더는 쓰지 않는 지구 육지 마스크(`public/textures/earth-landmask.png`)와 이를 만들던 `products:render --landmask`, 바닥글·README 출처의 NASA Blue Marble 표기

## 1.3.0 - 2026-12-05

### 추가

- 첫 방문 인트로 COURT ZERO: Jordan Brand "Court Zero"(2016) 시작 화면을 그대로 옮김. 겹겹의 붉은 원 HUD가 그려지고 흰 선이 가운데를 가르며 COURT ZERO 글자와 육각 START 버튼이 나옴. 약 4초 뒤 48개 조각이 흩어지며 메인이 드러남. START·`연출 건너뛰기`·`01 소개`·Escape로 바로 넘어갈 수 있고, 같은 탭에서는 한 번만 보이며(`sessionStorage`) 동작 줄이기에서는 건너뜀
- 메인 `/`를 LokAI(lokai.tech/en) 구성으로 새로 만듦: 큰 제목과 픽셀 장식, 끌고 크기를 바꾸는 상담 창(자동 대화), 마우스를 따라 켜지는 격자 조각, 마우스 커서, 부드러운 스크롤(Lenis), 가로로 흐르는 큰 제목, 겹쳐 쌓이며 흐려지는 카테고리 카드 6장, 줄 단위 등장, 가운데가 강조된 추천 상품 3점, 상담·추천 진입, 페이지 뒤에서 드러나는 바닥 메뉴. 쇼핑몰·이벤트·상담·추천·관리로 가는 진입은 메뉴·히어로·카드·추천 상품·바닥 메뉴에 둠
- 의존성: `gsap`(ScrollTrigger·SplitText), `lenis`. 글꼴 Space Grotesk·Inter, LokAI 장식 SVG 5장을 저장소에 포함(오프라인 그대로)
- 단위 테스트(인트로 동작)와 E2E(인트로 자동 이동·건너뛰기·Escape·동작 줄이기·오프라인·axe, 메인의 모든 화면 축 진입)

### 변경

- `/`의 지구 인트로(three.js)와 상품 검색창을 걷어 냄(`_pages/intro` → `_pages/home`). 시각 회귀 기준 이름 `intro` → `home`
- 보조 글자색을 레퍼런스보다 조금 진하게 써서 글자 대비 4.5:1을 맞춤

## 1.2.2 - 2026-11-27

### 추가

- `bun run check`(`scripts/check.ts`): CI와 같은 검사를 로컬에서 한 번에. 단계(`static`·`build`·`e2e`·`vitals`·`lighthouse`)로도 돌리고, 바뀐 워크스페이스(와 그것을 쓰는 쪽)만 검사. CI도 이 스크립트를 부름
- 커버리지 기준(`scripts/coverage.ts`, Bun test `--coverage`): 로직 계층 80% 이상, 전체는 지금 값(웹 줄 88%·함수 80%, catalog 98%·91%, consult 93%·88%, realtime 92%·96%) 아래로 못 내려감. CI 요약에 표
- 시각 회귀: Playwright `toHaveScreenshot`으로 주요 화면 11개 × 데스크톱·모바일(동작 줄이기·애니메이션 멈춤·3D 캔버스와 현재 시각 가림). 기준 이미지는 Linux CI 결과물
- 성능: size-limit(클라이언트 JS 665 kB·글꼴 1.7 MB), Lighthouse CI(데스크톱, 화면별 기준, 결과는 파일로만), 3D 화면 Web Vitals(LCP·CLS)·초당 프레임 검사
- 접근성: axe로 오류 상태(로그인 실패·결제 빈 칸·추천 미선택)와 모바일 화면 10개 추가 검사
- 실시간 서버 부하 측정 `bun run load:realtime`(autocannon, 로컬 전용)

### 변경

- CI를 잡으로 나눔: 바뀐 워크스페이스 → 정적 검사 · 빌드 → E2E 4조각(chromium 2·오프라인·시각 회귀+3D 성능)·Lighthouse 수집 10조각(3D 화면은 회차별) 병렬 → Lighthouse 판정(3회 중앙값). 빌드 결과(.next)를 아티팩트로 다시 씀
- CI 캐시(Bun 설치·`.next/cache`·Playwright 브라우저), 문서만 바뀌면 건너뜀, 실패할 때만 리포트·차이 이미지 7일 보관
- 루트 `check` 스크립트가 `biome check .`에서 전체 검사로 바뀜(린트·서식은 그대로 `lint`·`format:check`)

### 수정

- 좁은 화면에서 쇼핑몰 지도 높이가 0으로 접혀 지도가 안 보이고 착륙 지점 버튼이 한곳에 겹치던 문제(axe target-size 위반)

## 1.2.1 - 2026-11-27

### 수정

- `.env` 없이 받아서 실행하면 데모 모드가 꺼져 데모 입장 버튼("손님으로/관리자로 둘러보기")이 없고 관리 대시보드가 비며, `build`·`start`(운영 모드)는 `BETTER_AUTH_SECRET`이 없어 로그인이 필요한 화면이 오류로 멈추던 문제. `NEXT_PUBLIC_DEMO`가 비면 데모 모드로 켜고 `0`일 때만 끔(공개 데모 배포는 이미 `1`이라 그대로, `0`이면 원래 동작 그대로)
- 실시간 상담 서버가 없거나 닿지 않을 때 대화창이 비어 있던 문제. "○○ 서버에 연결할 수 없습니다" 안내(`role="status"`)와 함께 데모 대화(질문 → 추천 답)를 먼저 보여 주고 브라우저 안 상담 봇이 이어서 답함. 언어를 바꿔도 다시 연결하지 않음

### 추가

- 오프라인 E2E를 모든 라우트·주요 상태로 넓힘: 카테고리·상품 상세·이벤트 행성 6개씩, 장바구니, 로그인·가입, 404, 인트로 착륙 상태, 상담 데모 대화와 봇 답, 추천 결과, 영어 화면, 손님 데모 입장 → 시험 결제 → 주문 상세·목록, 관리자 데모 입장 → 대시보드·주문·상품. 화면마다 내용·외부 요청 0건·깨진 그림·오류 화면·끝나지 않는 로딩(`aria-busy`)·페이지 오류·axe를 검사
- `E2E_BASE_URL`로 배포본에 같은 오프라인 검사를 돌림(그 주소 밖 요청을 끊음)
- 데모 플래그 해석·상담 데모 대화·연결 실패 대체 단위 테스트

## 1.2.0 - 2026-11-23

### 변경

- 장바구니 상태를 `useSyncExternalStore` 직접 구현에서 Valtio(`proxy`·`useSnapshot`·`subscribe`) 스토어로 옮김(`entities/cart`). 공개 API(`useCart`·`cartActions`)·화면·접근성은 그대로이고, 저장 키 `01-cart`와 형식도 같아 기존 사용자 장바구니가 유지됨. 서버 렌더는 빈 목록, 마운트 뒤 저장값을 채워 hydration 경고 없음

### 추가

- 의존성 `valtio` 2.3.2, 장바구니 스토어 단위 테스트(담기·수량·비우기, localStorage 저장 형식, 다른 탭 동기화)

## 1.1.0 - 2026-11-23

### 추가

- 검색·공유 기초: `sitemap.xml`(공개 화면·카테고리·상품 상세 전부, 비공개 제외), `robots.txt`(공개 허용·`/admin`·`/login`·`/checkout`·`/cart`·`/orders`·`/signup`·`/api` 차단·sitemap 주소), `manifest.webmanifest`(이름 01, 로고 파생 아이콘). 모두 `BETTER_AUTH_URL`(없으면 운영 주소) 기준 절대 주소이며 외부 요청 없이 빌드됨
- JSON-LD: 홈에 WebSite·Organization, 상품 상세에 Product(가격·통화 KRW)·BreadcrumbList. `<`를 `\u003c`로 이스케이프하는 `JsonLdScript`(린트 예외는 이 파일 한 곳)
- 상담 봇 답변 스트리밍: `packages/consult`의 `streamReply(text)`(`async function*`)가 답을 단어 단위로 흘려 보내고, 상담 화면이 점진적으로 표시. "동작 줄이기"면 즉시 전체 표시, 흘리는 동안 로그는 `aria-busy`라 스크린리더는 완성된 문장을 한 번만 읽음. Socket.IO·MQTT 실시간 연결의 동작은 그대로

### 변경

- 홈·쇼핑몰·카테고리·상품·이벤트·이벤트 목록·상담·추천 화면의 `metadata`에 설명·canonical(`alternates.canonical`)·Open Graph를 채움

## 1.0.6 - 2026-11-23

### 추가

- 화면별 테마: 인트로는 Language Explorer(순수 검정·흰 글자·회색 `#9aa0a6`·구글 파랑 강조), 이벤트는 Astral Frontier(숯빛 바탕·장밋빛 회갈색 글자·금색 강조), 쇼핑몰은 Window to Mars(따뜻한 검정·크림·화성 주황)의 색을 따름. `ThemeScope`가 경로에 맞는 `data-theme`을 켜고, 머리글·바닥글·버튼·초점 표시도 그 화면 색으로 바뀜(밝은 화면은 강조색만 바뀜)

- 인트로를 Language Explorer 구성 그대로 다시 만듦: 위 띠(로고·메뉴·언어), 큰 제목과 설명, 상품·카테고리 검색창(결과를 눌러 상세로 이동), 카테고리 알약 6개, 아래 안내 카드(닫기 가능)와 World Overview·GitHub 보기. 착륙 뒤 쇼핑몰·이벤트 버튼은 그대로 나타남

### 변경

- 모든 페이지에서 로고 옆 "01" 글자를 없애고 로고 심벌만 씀(`Logo`에서 글자 부분 제거)

### 수정

- 행성 셰이더가 색을 sRGB로 변환하지 않아 모든 행성이 어둡고 탁하게 보이던 문제를 고침(`colorspace_fragment`). 쇼핑몰 행성 01이 레퍼런스(Window to Mars)처럼 밝은 주황 계열로 보임
- 쇼핑몰 첫 화면을 레퍼런스에 맞춤: 행성이 잘리지 않고 한 화면에 들어오게 크기·위치 조정, 행성 팔레트를 밝고 부드럽게, 왼쪽 패널의 어두운 배경·흐림 제거, "행성 탐사" 버튼을 더 밝은 주황(`#c24f17`, 흰 글자 대비 4.5:1 이상)과 은은한 빛으로

## 1.0.5 - 2026-11-23

### 수정

- 공개 데모에서 시험 결제를 마치면 주문 상세가 "찾는 페이지가 없습니다"로 열리던 문제를 고침(운영 구매 흐름 12회 중 7회 실패 재현). 1.0.4로 로그인은 유지되지만 주문이 인스턴스 메모리 DB에만 있어 다른 인스턴스가 그 주문을 몰랐음 → 데모에서만 최근 주문을 사용자 쿠키(`zo_demo_orders`, 4 KB 안, 7일)에 함께 담고, 주문·주문 상세를 열 때 그 쿠키의 이 사용자 주문을 이 인스턴스 DB에 되살림(zod 검증, 다른 사용자 주문은 무시). 관리 화면의 주문 목록과 상태 변경은 인스턴스마다 따로인 한계가 그대로 있음

### 추가

- 주문 쿠키 직렬화·크기 제한·되살리기(중복 방지, 다른 사용자 주문 무시)·스냅숏 단위 테스트

## 1.0.4 - 2026-11-23

### 수정

- 공개 데모에서 "손님으로 둘러보기" 직후 결제(`/checkout`)·계정 화면으로 가면 로그인 화면으로 되돌아가던 문제를 고침. 원인: `BETTER_AUTH_SECRET`이 없는 데모에서 서버리스 인스턴스마다 서명 키를 새로 만들어, 한 인스턴스가 낸 세션 쿠키를 다른 인스턴스가 읽지 못했음(운영에서 병렬 요청 30회 중 25~30회 실패를 재현). 데모 모드에서 환경 변수가 없을 때만 코드에 공개된 데모 서명 키(`DEMO_SESSION_SECRET`, 비밀이 아님)를 모든 인스턴스가 같이 쓰고, 세션 쿠키 캐시를 24시간으로 늘림. 데모가 아닌 운영은 그대로 `BETTER_AUTH_SECRET`이 필수
- 데모에서 다른 인스턴스에서 가입한 사용자가 주문·결제가 참조하는 사용자 행이 없어 실패하지 않도록, 쿠키로 알게 된 사용자를 이 인스턴스 DB에 채움(`ensureUserRow`)

### 추가

- 서명 키 결정(`resolveAuthSecret`), 서로 다른 인스턴스 사이의 세션 유지, 사용자 행 보충 단위 테스트

## 1.0.3 - 2026-11-23

### 변경

- 이벤트 행성 지도를 레퍼런스(Astral Frontier)에 맞춰 다시 그림: 따뜻한 회갈색 글자와 풀색 수치, 안개·거친 질감 바탕, 점선 격자와 모서리 꺾쇠, 점선으로 이어진 점 궤도와 꼭짓점 위 직선, 행성마다 다른 조준선 네 가지, 점선 리더가 있는 왼쪽 위 수치와 오른쪽 위 큰 "01/06" 번호, 눈썹 글자 양쪽의 점선 장식
- 행성에 올린 색이 지도 전체 배경에 은은하게 번짐

### 추가

- 행성에 마우스를 올리거나 초점을 주면 정보 카드(번호, 대표 상품 사진, 행성 이름, 한 줄 소개, 할인 상품 수·최대 할인, 탐사 안내)가 뜸. `role="tooltip"`·`aria-describedby`로 연결하고 Esc로 닫으며, 카드 위에 마우스를 올려도 유지되고 지도 밖으로 나가지 않게 위치를 맞춤
- HUD 글자용 Oxanium 글꼴(SIL OFL 1.1)을 저장소 안에 둠(오프라인 동작 유지)
- 행성 지도 카드 E2E 테스트

## 1.0.2 - 2026-11-22

### 변경

- 머리글에서 로고 옆 "01" 글자를 빼고 로고 심벌만 둠(대체 텍스트 "01", 링크 이름은 "홈"). 인트로·바닥글 로고는 그대로

## 1.0.1 - 2026-11-22

### 변경

- 로고·파비콘을 왕관 아이콘(RAON, Flaticon)에서 01 전용 로고(빨간 원형 "1", 아는 디자이너의 선물·사용 허락)로 바꿈. 흰 바탕과 그림자를 걷어 낸 벡터 SVG로 머리글·인트로에 쓰고(대체 텍스트 "01"), 어두운·밝은 화면 모두에서 보임
- 파비콘 `favicon.ico`(16·32·48), `icon.png`(512), `apple-icon.png`(180, 흰 바탕) 새로 만듦
- 바닥글·README의 출처를 새 로고로 바꾸고 Flaticon 표기를 뺌

### 추가

- OG·트위터 공유 이미지(1200×630: 로고, 서비스 이름, 한 줄 소개, 행성 01)와 대체 텍스트, `openGraph`·`twitter` 메타데이터, 운영 주소를 가리키는 `metadataBase`
- 로고 원본에서 로고 SVG·파비콘·OG 이미지를 만드는 스크립트(`bun run --filter @01/web brand`)

## 1.0.0 - 2026-11-22

선글라스·슈트·넥타이·팔찌·반지·목걸이를 파는 가상 패션 쇼핑몰 01의 첫 버전입니다.

### 추가

- 인트로: 점으로 그린 지구(NASA Blue Marble 육지 마스크)가 돌다가 대한민국 서울에서 멈추고 주황색으로 하이라이트된 뒤, 왼쪽 "쇼핑몰"·오른쪽 "이벤트" 버튼 레이어가 열림(Language Explorer의 연출). 연출 건너뛰기 버튼, "동작 줄이기"면 바로 착륙 상태
- 쇼핑몰 메인: 왼쪽 HUD 패널과 궤도선이 감긴 행성 01(Window to Mars의 첫 화면 구성), 잡음·크레이터·협곡으로 만든 지형 지도에서 카테고리 착륙 지점을 골라 그 구역 상품을 봄(끌기·휠·방향키·확대 버튼)
- 이벤트: 휠을 내리면 카메라가 물러나며 행성 여섯 개의 지도가 열리고, 그때부터 행성에 마우스를 올려 HUD 수치를 보고 눌러 카테고리 할인으로 감(Astral Frontier의 연출). 할인 목록은 위 이벤트 배너, 가운데 할인 상품, 아래 페이지 이동
- 상품 48개(6카테고리 × 8개) 목록·정렬·상세, 상품 이미지는 three.js 렌더 스튜디오로 직접 모델링해 만든 3D 렌더(실제 제품을 조사해 형태·재질만 반영, 가상 상품명)
- 장바구니(브라우저 저장, zod 검증), 주문서(React Hook Form + zod, 오류 요약·칸별 오류), 시험 결제(승인·거절 카드, 결제 대행 연결부 `PaymentGateway`), 주문 내역·상세
- 실시간 상담: `apps/realtime`(Socket.IO + Aedes MQTT 브로커, 세션별 토픽 권한), 서버가 없거나 닿지 않으면 브라우저 안 상담 봇으로 바꾸고 안내. 상담 봇은 추천·배송·교환·사이즈·결제·이벤트 질문에 답하고 상품을 추천
- 스타일 추천(자리·스타일·예산·카테고리), 상품 상세의 "함께 하면 좋은 상품"(규칙 기반 추천)
- 인증: Better Auth 이메일 가입·로그인, 데모 모드의 "손님으로 둘러보기"·"관리자로 둘러보기"
- 관리: 30일 매출·주문·평균 주문 금액·구매 고객, 일별·카테고리별 매출 차트(Recharts, 같은 숫자의 표 포함), 주문 상태 변경, 상품별 판매 수량
- 데모 모드(`NEXT_PUBLIC_DEMO=1`): 메모리 PGlite + 같은 값이 나오는 시드(가상 손님 10명, 지난 30일 주문 72건), 데모·초기화 안내
- 한국어·영어(next-intl), 어두운·밝은 화면(next-themes), 글꼴 Maven Pro·엘리스 디지털배움체(저장소 안), 왕관 로고·파비콘(RAON-Monorepo)
- 오프라인 동작: 글꼴·이미지·텍스처를 모두 저장소에 두고, DB는 프로세스 안 PGlite, 결제는 시험 결제, 상담은 브라우저 봇으로 대체해 네트워크 없이 모든 화면이 뜸
- 품질: TypeScript 7 strict, Biome(린트·서식·접근성 규칙), Steiger(FSD), Bun test 단위·컴포넌트·실시간 서버 통합 테스트, Playwright E2E(구매 흐름·이벤트·상담·추천·관리·언어 전환), axe(어두운·밝은 화면, 로그인 뒤 화면), 키보드·동작 줄이기 검사, 오프라인 E2E, GitHub Actions CI
- 보안 헤더(CSP, X-Frame-Options 등), 로그인 뒤 돌아갈 주소 검증(열린 리디렉션 막기), 주문 금액은 서버에서 다시 계산

### 수정

- 공개 데모의 별칭 도메인(`01-ryushin01.vercel.app`)에서 로그인·데모 입장이 "Invalid origin"(403)으로 막히던 문제: Better Auth가 믿는 출처를 기준 주소 하나에서 운영 별칭·배포 주소 전체로 넓히고, 운영 기준 주소(`BETTER_AUTH_URL`)를 정함

### 요건 밖에서 더한 것

- WebGL이 없는 브라우저를 위한 정적 화면과 3D 없이 쓰는 행성·카테고리 목록
- Chakra(Emotion) 스타일을 `<head>`로 보내는 레지스트리(하이드레이션 불일치 방지)
- 차트의 데이터 표, 지도 키보드 조작, 모바일에서 머리글 메뉴를 두 줄로
