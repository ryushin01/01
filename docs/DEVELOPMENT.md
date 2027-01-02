# 개발 안내

구조와 설계 이유는 [ARCHITECTURE.md](ARCHITECTURE.md), 흐름 그림은 [sequence-diagrams.md](sequence-diagrams.md), 배포는 [DEPLOYMENT.md](../DEPLOYMENT.md), 문제 해결은 [RUNBOOK.md](RUNBOOK.md)에 있습니다.

## 준비

```bash
bun install            # Bun 1.4. Husky 훅도 함께 설치됨
bun run dev:web        # http://localhost:3000 (.env 없이 데모 모드)
bun run check static   # 린트·서식·마이그레이션 산출물·타입·단위 테스트
```

환경 변수 이름과 뜻은 `.env.example`에 있고, 없어도 모든 화면이 뜹니다.

## 클라이언트 상태(Valtio)

- 장바구니(`entities/cart/model/store.ts`)는 Valtio `proxy` 스토어입니다. `useCart()`(내부 `useSnapshot`)로 읽고 `cartActions.add·set·clear`로 바꿉니다(순수 계산은 `cart.ts`).
- 저장: 키 `01-cart`, 형식 `CartLine[]` JSON(바꾸지 않음, 기존 사용자 데이터가 그대로 읽힘). 저장값 읽기·바로 저장·다른 탭(`storage` 이벤트)과 맞추기는 `shared/lib/storage`의 `createStorageSync`가 하고, 찜·최근 본 상품 스토어(`createSlugListStore`)도 같은 함수를 씁니다(1.18.0).
- 서버에서는 값을 바꾸지 않아 늘 빈 목록이고, 브라우저가 마운트한 뒤 저장값을 읽어 채우므로 hydration 경고가 없습니다.
- 새 전역 상태도 서버 요청 사이에 공유되지 않는 클라이언트 전용 값에만 같은 방식으로 둡니다.

## 저장소 구조

```
apps/
  web/        Next.js 16 쇼핑몰(쇼핑·이벤트·상담·결제·관리)
  realtime/   Bun 서버: Socket.IO(:4001) + Aedes MQTT 브로커(ws :4002, tcp :1883) + 상담 봇
packages/
  catalog/    상품 48개, 카테고리, 할인가·페이지 나누기, 규칙 기반 추천(웹·실시간 서버 공용)
  consult/    상담 메시지 스키마(zod), MQTT 토픽·Socket.IO 이벤트 이름, 상담 봇 응답 규칙
```

## 웹 앱 구조(FSD)

`apps/web/src`는 Feature-Sliced Design입니다. 층 순서는 `_app → _pages → widgets → features → entities → shared`이고 Steiger(`bun run lint:fsd`)가 검사합니다.

- `app/`: Next.js 라우트. `_pages`를 다시 내보내기만 합니다. `(site)` 묶음은 머리글·바닥글·데모 안내가 있는 쇼핑몰 틀, `/`(인트로)만 전체 화면입니다.
- `_pages/`: 화면마다 한 슬라이스. 한 화면에서만 쓰는 UI·Server Action·모델은 그 슬라이스에 둡니다(예: 결제 `_pages/checkout`, 상담 `_pages/consult`, 사진 벽 `_pages/shop`).
- `widgets/`: 머리글(`site-header`)·바닥글(`site-footer`)·데모 안내(`demo-banner`)·상품 격자(`product-grid`). 여러 화면 공용
- `features/`: `sign-in`(로그인·가입·데모 입장·로그아웃), `preferences`(언어·테마), `wishlist`(찜)
- `entities/`: `product`(카드·가격), `cart`(Valtio 장바구니 스토어, 브라우저 저장), `order`(상태·집계·조회)
- `shared/`: `auth`(Better Auth·데모 세션), `db`(PGlite·Drizzle, 서버 모드), `demo`(공개 데모의 브라우저 데모 DB·시드), `config`(환경 변수·보안 헤더), `i18n`(next-intl 메시지), `lib`(`useMediaQuery`·`useReducedMotion`·서울 시각·WebGL 확인, three.js 도우미는 `lib/three`로 따로 가져옴), `seo`(메타데이터·JSON-LD·sitemap), `ui`(Chakra 테마·글꼴·Emotion 레지스트리), `testing`

서버 전용 코드는 `index.server.ts`로 따로 내보냅니다(`shared/auth`, `entities/order`).

## 데이터

- DB는 PGlite(프로세스 안 Postgres) + Drizzle ORM입니다. 표는 Better Auth 기본 표, `orders`·`order_items`·`payments`, 관리자가 고친 재고 `product_stock`, 관리자가 고친 이름·정가 `product_overrides`입니다(상품 자체는 코드에 있음). 스키마는 `shared/db/schema.ts`이고, 바꿀 때는 아래 "스키마 변경 절차"를 따릅니다.
- 데모 모드(`NEXT_PUBLIC_DEMO`가 비었거나 `1`, `.env` 없이 받아서 실행하면 이 모드): 서버 없이 정적으로 내보내고, 계정·세션·주문은 브라우저 데모 DB(`shared/demo`, localStorage `01-demo-db`·`01-demo-session`)에 둡니다. 처음 열면 시드(`shared/demo/seed.ts`: 데모 계정 2개, 가상 손님 10명, 지난 30일 주문 72건, 같은 시드라 매번 같은 값)를 저장하고, 안내 띠의 "데모 데이터 초기화"로 되돌립니다. 데모/서버 분기는 [ARCHITECTURE.md](ARCHITECTURE.md)의 "데모/서버 분기".
- 데모가 아닐 때(`NEXT_PUBLIC_DEMO=0`): `PGLITE_DATA_DIR`(기본 `.pglite`)에 저장하고 시드를 넣지 않습니다. `ADMIN_EMAILS`에 적은 이메일로 가입하면 관리자가 됩니다.
- 상품은 코드(`packages/catalog`)에 있습니다. 주문 품목은 당시 가격을 함께 저장합니다. 금액은 서버(`placeOrder`)가 상품 목록과 쿠폰 규칙(`_pages/checkout/model/coupon.ts`)으로 다시 계산하며 브라우저가 보낸 금액은 쓰지 않습니다.

### 스키마 변경 절차

1. `apps/web/src/shared/db/schema.ts`를 고칩니다.
2. `bun run --filter @01/web db:generate`로 마이그레이션 SQL·스냅샷(`apps/web/drizzle/`, `meta/` 포함)과 번들용 모듈(`migrations.gen.ts`)을 만듭니다. 열 이름 바꾸기처럼 `drizzle-kit`이 되묻는 변경은 `apps/web` 폴더에서 `bun run db:generate`로 돌려 터미널에서 답합니다.
3. 스키마와 산출물을 같은 커밋에 넣습니다.
4. 데모 짝을 맞춥니다.
   - 서버 액션(`"use server"`)을 만들거나 내보내기를 바꾸면 옆의 `*.demo.ts`도 같은 이름·같은 내보내기로 맞춥니다.
   - 저장하는 모양이 바뀌면 브라우저 데모 DB(`shared/demo`의 스토어·시드)도 맞춥니다.
   - `"use server"`가 없지만 서버에 기대는 모듈(예: `shared/auth/client.ts`)은 자동으로 찾지 못합니다. `*.demo.ts` 짝을 두고 `shared/config/build-modes.test.ts`의 `SERVER_BACKED_MODULES`에 더합니다.
5. `bun run check static`(산출물이 스키마와 맞는지)과 `bun run check build`(데모 짝과 서버·정적 빌드)로 확인합니다. CI도 같은 명령으로 검사합니다.

`check static`은 `db:generate`를 직접 돌려 파일이 달라지면 실패합니다. 이때 만들어진 파일은 작업 폴더에 남으므로, 내용을 확인해 커밋하거나 되돌립니다. DB를 바꾸는 PR의 승인, 운영 적용, 되돌리기는 [DEPLOYMENT.md](../DEPLOYMENT.md)의 "DB 마이그레이션(서버 모드)"에 있습니다.

## 인증

서버 모드는 Better Auth 이메일·비밀번호 로그인, Drizzle 어댑터, `nextCookies` 플러그인입니다. 사용자 표에 `role`(customer·admin)을 더했습니다. `BETTER_AUTH_SECRET`이 없으면 로컬 개발에서는 서버가 켜질 때마다 새 값을 만들고, 운영에서는 오류로 멈춥니다. 공개 데모는 같은 화면이 `shared/auth/client.demo.ts`(가입·로그인·로그아웃, 비밀번호는 SHA-256 해시로만)와 `features/sign-in/api/demo-sign-in.demo.ts`(데모 입장)로 브라우저 데모 세션을 씁니다. 로그인이 필요한 데모 화면은 `useRequiredUser`가 세션이 없으면 `/login?next=`로 보냅니다.

## 결제

`_pages/checkout/model/payment.ts`의 `PaymentGateway`가 결제 대행 연결부입니다. 지금은 시험 결제(`mockGateway`)만 있습니다: `4000 0000 0000 0002`는 거절, 그 밖은 승인. 거절도 결제 기록(`payments`)에 남깁니다. 실제 대행사를 붙이려면 같은 모양으로 구현하고 키는 서버 환경 변수에만 둡니다(`NEXT_PUBLIC_*` 금지).

## 실시간 상담

- `apps/realtime`이 Socket.IO와 Aedes MQTT 브로커를 함께 띄웁니다. 손님 MQTT 클라이언트는 `01/consult/<세션>/in`에만 보내고 `01/consult/<세션>/out`만 구독할 수 있습니다(와일드카드 구독은 SUBACK 128로 거부).
- 응답 규칙은 `packages/consult`의 `replyTo`(의도·카테고리·상황 키워드 → 답과 추천 상품)입니다. 서버와 브라우저 안 상담 봇이 같은 함수를 씁니다.
- 웹(`_pages/consult/model`)은 `NEXT_PUBLIC_REALTIME_URL`·`NEXT_PUBLIC_MQTT_URL`이 있으면 그 방식을 고를 수 있게 하고, 3초 안에 연결되지 않으면 브라우저 안 상담 봇으로 바꾸고 안내합니다. 주소가 없으면 처음부터 브라우저 안 상담 봇입니다(공개 데모).

## 인트로·메인(`_pages/home`)과 3D 화면

- 인트로(`descent-intro.tsx`): 첫 방문에만 `/` 위에 뜨는 `role="dialog"`("01 시작 화면")입니다.
  - 차례: 원이 채워지며 3·2·1 → 달에 선 우주인과 지구 → 지구로 다가가 구름 아래 광화문 → 매장 옥상의 망원경 → 1층 입구 → `/shop`. 대화상자 안의 스크롤 하나로 앞뒤로 움직입니다.
  - 장면(`lib/descent/`): three.js WebGPU판(WebGPU가 없으면 WebGL2)과 TSL 셰이더입니다. 노드를 이어 붙이는 코드라 이 폴더만 자바스크립트(`.mjs`)이고, 밖에서 쓰는 모양은 `scene.d.mts`에 적습니다. 첫 방문에만 따로 받는 조각이며 `.size-limit.js`에서 따로 잽니다.
  - 자료(`public/intro/`): 달 지형·우주복·지도·지구 그림·매장 건물·망원경. 출처는 README에 있습니다.
  - 지역: 관리 화면(`/admin/region`)에서 고릅니다. 목록은 `shared/config/intro-region.ts`에 있습니다(지도 자료와 매장 자리, 이름은 번역 파일의 `intro.regions`).
  - 대체: 그래픽 장치가 없거나(소프트웨어 WebGL) 데이터 절약 모드, 3D를 받지 못했을 때, 열린 뒤 2초 동안 초당 12장을 못 그리면 장면에서 뽑은 그림 6장(`still-*.webp`)이 스크롤을 따라 바뀝니다.
  - 넘기기: `건너뛰기`·Escape는 메인으로, 끝까지 내려가면 `/shop`으로 갑니다. 같은 탭에서는 한 번만(`sessionStorage`의 `zero1-intro`), 다른 날 다시 오면 원만 1초쯤 짧게(`localStorage`의 `zero1-intro-seen`) 보이고, "동작 줄이기"에서는 건너뜁니다.
  - 서버가 그린 HTML로 먼저 보이므로, React가 붙기 전에 누른 Escape는 첫 그림 전에 도는 판별 스크립트(`INTRO_BOOT_SCRIPT`)가 받아 `data-intro`를 `done`으로 바꿉니다.
- 메인 `/`(`home-page.tsx`): LokAI 구성입니다. 메인은 three.js를 쓰지 않습니다.
  - 구성: 큰 제목, 끌고 크기를 바꾸는 상담 창(`hero-chat.tsx`, 자동 대화), 마우스를 따라 켜지는 격자 조각(`grid-hover.tsx`), 부드러운 스크롤(Lenis), 카테고리 카드 6장, 추천 상품 3점, 바닥 메뉴
  - 쇼핑몰·이벤트·상담·추천·관리로 가는 진입이 메뉴·히어로·카드·바닥 메뉴에 있습니다.
  - 장식 SVG 5장(`public/images/elements`)과 글꼴(Chakra Petch·구름 산스)은 저장소 안에 있고, 스타일은 CSS 모듈(Stylelint 검사)입니다.
- 쇼핑몰(`_pages/shop`): 상품 사진 384장이 깔린 사진 벽과 반원 다이얼입니다.
  - 차례와 자리는 `model/wall.ts`(순수 계산), 그리기와 손 움직임은 `lib/wall-engine.ts`(2D 캔버스), 글자와 단추는 `ui/photo-wall.tsx`, 크게 보기는 `ui/photo-view.tsx`(네이티브 `<dialog>`)입니다.
  - 굴리면 크기, 끌면 이동, 다이얼을 돌리면 옆으로, 기준(가격·카테고리·색·스타일)을 바꾸면 보던 사진을 가운데 둔 채 다시 늘어섭니다. 주소의 `#tone`, `#<상품>-<번호>`로 그 기준과 사진이 열립니다.
  - 키보드: 가운데의 "크게 보기" 버튼에서 화살표·Enter·+·−·E. 사진 벽 아래에 카테고리 목록이 늘 있습니다.
  - 사진은 `bun run --filter @01/web wall:render`로 만듭니다(각도 8가지, 배경지는 상품의 대표 색 계열). 상품을 더하거나 `render` 값을 바꾸면 다시 돌립니다. 칸 수(32×12)는 상품 48개 × 8장과 같아야 하고 `wall.test.ts`가 확인합니다.
- 반원 다이얼(`shared/ui/dial`): 목록의 가격대와 상세의 돌려 보기가 함께 씁니다. 눈금이 링크면 Tab·Enter로, 아니면 안의 슬라이더에서 화살표로 바꿉니다.
  - 돌려 보기 그림은 `bun run --filter @01/web turn:render`로 만듭니다(상품마다 16방향을 한 장에). 상품을 더하거나 `render` 값을 바꾸면 다시 돌립니다.
- 머리글 높이와 데모 띠 높이는 `--header-height`·`--demo-height`(`shared/ui/theme.ts`)에 있고, 사진 벽이 그 값으로 첫 화면을 딱 채웁니다.
- 이벤트(`_pages/event`): 화면에 붙은 무대 하나에서 장면 넷(불꽃·소개·이야기·모음)과 할인 카드가 굴린 만큼 이어지고, 끝에서 처음으로 돌아옵니다. 원본과의 대조표는 [EVENT-REFERENCE.md](EVENT-REFERENCE.md).
  - 장면 차례·색·나타나고 번지는 구간은 `model/scenes.ts`, 물감·불꽃·번지는 경계는 `lib/fire.ts`(three.js 없이 WebGL2 셰이더), 불꽃 아이콘과 휜 영문은 `lib/emblem.ts`, 글과 상품은 `ui/fire-stage.tsx`입니다.
  - 글자는 이벤트 글에 쓰는 글자만 담은 명조(`GowunBatang-event.woff2`)입니다. 글을 바꾸면 글꼴도 다시 받습니다.
  - 무대가 도는 동안에는 머리글을 둥근 메뉴 단추로 열고, 바닥글과 아래 목록은 감춥니다. 움직임 줄이기나 그래픽 장치가 없는 기기에서는 날아다니는 불꽃 없이 머리글·할인 목록·바닥글이 그대로 보입니다.
  - 안 보이는 장면의 링크는 숨깁니다. 그리는 속도가 느리면 스스로 성기게 그립니다. 상품 그림은 `bun run --filter @01/web event:render`로 만듭니다.
- WebGL이 없으면 쇼핑몰·이벤트 화면은 정적인 화면과 목록을 보여 줍니다.

## React 최신 API

React 19.3을 쓰며, 이펙트는 아래 방식으로 씁니다(까닭은 [ADR-003](adr/003-react-19-effect-patterns.md)).

| 하려는 일                                         | 쓰는 것                                                    | 예                                                              |
| ------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------- |
| 이펙트·타이머·그리기 루프 안에서 최신 값을 읽기   | `useEffectEvent`(의존성 배열에 넣지 않음)                  | `planet-map.tsx`의 `currentSite`, `use-consult.ts`의 `showDemo` |
| 요소가 화면에 있는 동안만 필요한 일(리스너, 루프) | ref 콜백과 그 정리 함수(컴포넌트 밖 함수)                  | `grid-hover.tsx`의 `mountGrid`, `hero-chat.tsx`의 `makeMovable` |
| 미디어 쿼리·시스템 설정 읽기                      | `useMediaQuery`·`useReducedMotion`(`useSyncExternalStore`) | `home-cursor.tsx`                                               |
| 리스너 여러 개 떼기                               | `AbortController`의 `signal` 하나                          | `home-motion.tsx`                                               |
| 화면 사이에 이어지는 요소                         | `<ViewTransition name>`                                    | `ProductCard` ↔ `ProductImage`                                  |
| 서버 요청 중 표시                                 | `useTransition`의 `pending`                                | `checkout-form.tsx`                                             |

- 렌더 중에 ref 값을 바꾸지 않습니다(`ref.current = …`는 이펙트나 이벤트 핸들러 안에서만).
- Effect Event는 이펙트 안에서만 부릅니다. 클릭 핸들러에는 평범한 함수를 씁니다.
- `<ViewTransition>`의 `name`은 한 화면에서 겹치면 안 됩니다. 같은 상품 카드가 두 번 나올 수 있는 화면은 한쪽에 `morph={false}`를 줍니다.
- three.js 화면을 새로 만들면 `shared/lib/three`의 `fitToCanvas`(크기 맞추기)·`toCanvasPoint`(3D → 화면 좌표)·`disposeStage`(떠날 때 GPU 자원 해제)를 씁니다.
- 행성 자리는 `apps/web/public/3d/<자리>.glb|.gltf`를 넣으면 glTF 모델로 바뀝니다. 서버 컴포넌트가 `readModelFiles()`(`shared/lib/three/index.server`)로 폴더를 읽어 넘기고, 클라이언트가 `attachModel`로 기본 행성 메시에 붙입니다(없거나 망가지면 기본 행성). 자리 이름·크기·압축 기준은 [3D_MODELS.md](3D_MODELS.md).

## 주석

소스에는 신입 프론트엔드 개발자가 읽을 수 있는 설명 주석을 답니다(1.6.1에서 전체에 적용).

- 기준(2026-12-08): 로직·화면 코드는 의미 있는 줄(왜·규칙·주의점·낯선 문법)에만 줄 위에 답니다. 단순 대입·단순 import·이름만 봐도 아는 줄에는 달지 않습니다. 데이터·생성 파일(시드, JSON, `drizzle/`, `migrations.gen.ts` 등)은 파일 맨 위 설명만 둡니다. 이미 있는 주석은 그대로 두고, 새로 쓰거나 고치는 코드에만 적용합니다.
- 파일 맨 위: 이 파일이 무엇이고 왜 있는지. 처음 나오는 기술 낱말은 한 줄로 풀어 씁니다.
- 줄 위: 하는 일보다 **왜 그렇게 하는지**(접근성, 성능, 보안, 하이드레이션, 겪었던 함정).
- JSX 안에서는 자식 자리에 `{/* … */}`, 속성 줄과 `return (` 바로 아래에는 `// …`를 씁니다(`return (` 바로 아래에 `{/* */}`를 쓰면 문법 오류).
- 코드를 고치면 그 줄의 주석도 함께 고칩니다. 틀린 주석은 없는 것보다 나쁩니다.
- 알아 둘 점 둘:
  - Turbopack은 청크를 나눌 때 주석을 포함한 원본 크기를 봅니다. 주석만 늘려도 작은 청크가 따로 떨어질 수 있습니다(1.6.1에서 상담 화면의 320바이트 조각). 실행되는 코드는 같지만, 주석을 크게 늘린 뒤에는 `bun run check build`의 번들 크기를 봅니다.
  - 관리 화면의 Wanted Sans 부분 집합을 다시 만드는 스크립트(`apps/web/scripts/fonts/build-wanted.py`)는 소스의 글자를 주석까지 모읍니다. 한글 완성형 2,350자는 늘 들어 있으므로, 주석에 드문 글자·기호를 쓰지 않으면 글꼴 크기는 달라지지 않습니다.

## README 스크린샷

`docs/images/*.png`(1440×900)는 `apps/web/scripts/screenshots.ts`가 정적 데모를 열어 찍습니다. 화면이 바뀌면 다시 찍어 함께 커밋합니다.

```bash
bun run build
bun run --filter @01/web preview --port 3920    # 다른 터미널
bun run --filter @01/web screenshots            # 배포본으로 찍으려면 주소를 인자로
```

시각 회귀 기준 이미지(`apps/web/e2e/__screenshots__`)와는 다른 것입니다. 그쪽은 Linux CI 결과물로만 바꿉니다.

## 상품 렌더 스튜디오

`apps/web/scripts/product-studio`는 상품 이미지를 만드는 three.js 스튜디오입니다. `bun run --filter @01/web products:render [slug ...]`가 스튜디오를 브라우저용으로 묶어 Playwright Chromium(WebGL)에서 열고, 상품의 `render` 값으로 모형을 만들어 800×800 WebP로 저장합니다.

- 선글라스: 렌즈 윤곽 함수(사각 플랫바·캣아이·라운드·실드·직사각·오벌)를 테 두께만큼 키운 윤곽과 빼서 압출, 아세테이트(클리어코트, 대모 무늬 캔버스 텍스처, 투명 아세테이트는 투과), 금속 핀·관자놀이 플레이트, 반사 렌즈
- 슈트·넥타이: 평평하게 놓은 모습(flat-lay). 원단 결(능직)·핀스트라이프·글렌체크·헤링본·그레나딘·스트라이프·도트·메달리온을 캔버스로 그려 색·범프 텍스처로 씀
- 팔찌·목걸이: 곡선을 따라 고리를 놓는 인스턴스 체인(커브·케이블·박스·그래듀에이티드 링크), 스네이크 체인(마디 범프), 진주(이리데선스), 비드, 커프·뱅글, 랍스터 잠금
- 반지: 회전체(컴포트 핏 밴드·돔), 시그넷 면, 스톤(투과·굴절), 트위스트, 스택
- 조명: RoomEnvironment 반사 + 왼쪽 위 주광(VSM 부드러운 그림자) + 보조광, 따뜻한 회색 배경지

## 개발 도구

- 커밋 전 검사: Husky(`.husky/pre-commit`) → lint-staged가 바뀐 파일에만 `biome check --write`를, CSS에는 `stylelint --fix`를 돌립니다. `bun install`의 `prepare` 스크립트가 설치하며(`husky || true`) CI 등 `.git`이 없는 환경에서도 실패하지 않습니다. `--no-verify`로 우회하지 않습니다.
- Stylelint(`stylelint.config.mjs`, `stylelint-config-standard`): `bun run lint:css`(`--fix`는 `lint:css:fix`). CSS 모듈 클래스 이름은 카멜케이스를 쓰므로 클래스·키프레임 이름 패턴과 `:global`만 설정에서 조정했습니다.
- 번들 분석: `bun run analyze`가 webpack 빌드로 `@next/bundle-analyzer`를 켜(`ANALYZE=true`일 때만) `apps/web/.next/analyze/{client,nodejs,edge}.html`을 만듭니다. 기본 빌드(Turbopack)에는 영향이 없습니다. Turbopack 번들을 보려면 `bunx next analyze`도 쓸 수 있습니다.

## 접근성

- WCAG 2.2·KWCAG 2.2: 네이티브 요소, 텍스트 대비 4.5:1(axe로 어두운·밝은 화면 모두 검사), `:focus-visible` 외곽선, 조작 크기 24px 이상(주요 버튼 44px), 입력칸 레이블·오류의 `aria-invalid`·`aria-describedby`, 오류 요약 `role="alert"`, 바뀌는 안내 `role="status"`, 본문 바로가기, 페이지별 `<title>`, `lang`
- 3D 캔버스는 장식으로 숨기고 같은 기능을 버튼·링크·목록으로 둡니다. 차트는 같은 숫자를 담은 표(`<details>`)를 함께 둡니다.
- "동작 줄이기"를 켜면 CSS 전환과 3D 애니메이션을 멈춥니다.
- Biome의 a11y 규칙(recommended)과 Playwright axe(`e2e/a11y.spec.ts`, `e2e/offline.spec.ts`)가 자동 검사합니다.

## Emotion 레지스트리

Chakra UI 3의 스타일 엔진(Emotion)이 서버에서 만든 `<style>`이 본문에 섞이면 하이드레이션 불일치(React #418)가 납니다. `shared/ui/emotion-registry.tsx`가 `useServerInsertedHTML`로 스타일을 `<head>`에 보냅니다. 이 파일만 Biome의 `noDangerouslySetInnerHtml`을 끕니다(`biome.json` overrides, 내용은 Emotion이 만든 CSS뿐).

## 품질 검사 기준

`bun run check`와 CI가 함께 지키는 기준입니다(낮추지 않음).

- 커버리지: Bun test `--coverage`. 로직 계층(패키지·실시간 서버 전체, 웹은 `ui/`·`.tsx`를 뺀 모델·API·설정·DB·인증)은 80% 이상, 전체는 지금 값 아래로 못 내려갑니다(`scripts/coverage-thresholds.json`). CI 요약에 표가 나옵니다.
- 시각 회귀: Playwright `toHaveScreenshot`으로 주요 화면 11개를 데스크톱·모바일에서 비교합니다(동작 줄이기, 애니메이션 멈춤, 3D 캔버스·현재 시각 가림). 기준 이미지(`apps/web/e2e/__screenshots__`)는 Linux CI에서 만들었고 Linux에서만 비교합니다.
- 성능: size-limit(클라이언트 JS·글꼴 크기), Lighthouse CI(데스크톱, 결과는 파일로만 저장), 3D 화면 Web Vitals(LCP·CLS)·초당 프레임(`e2e/perf.spec.ts`). 기준은 측정값에 맞췄습니다.
- 접근성: axe로 모든 화면·주요 상태(오류·결과·로그인 뒤·밝은 화면·모바일)를 검사합니다.
- CI가 실패할 때만 Playwright 리포트·차이 이미지·Lighthouse 결과를 7일 보관으로 올립니다.

## 테스트

- 단위·컴포넌트: Bun test(`*.test.ts(x)`), 컴포넌트는 happy-dom + Testing Library(`shared/testing/renderWithProviders`)
- 실시간 서버: `apps/realtime/src/server.test.ts`가 빈 포트에 서버를 띄워 Socket.IO·MQTT(ws·tcp) 응답과 권한을 검사
- E2E: `apps/web/e2e`, 공개 데모와 같은 정적 빌드(`out/`)를 `scripts/serve-static.ts`가 Pages처럼(`_headers`·`_redirects`·404) 띄워 검사. `chromium`(흐름·axe·키보드·동작 줄이기), `offline`(localhost 밖 요청 차단), `visual-desktop`·`visual-mobile`(시각 회귀, Linux만), `perf`(3D Web Vitals·프레임)
- 시각 회귀 기준 이미지 바꾸기: Linux CI의 `E2E(visual-perf)` 잡이 실패하면 올리는 `playwright-visual-perf` 아티팩트에서 `test-results/…/<화면>-actual.png`를 받아 `e2e/__screenshots__/<프로젝트>/<화면>.png`로 바꿔 커밋합니다(기준이 아예 없던 화면은 아티팩트의 `e2e/__screenshots__`에 있음)(또는 Playwright 공식 Docker 이미지 `mcr.microsoft.com/playwright:v<버전>-noble`에서 `--update-snapshots`). macOS에서 만든 이미지는 쓰지 않습니다.
- CI 빌드 시간: Bun 설치 캐시·`.next/cache`·Playwright 브라우저 캐시, `concurrency`로 이전 실행 취소, 빌드 결과(정적 `out/`)를 아티팩트로 넘겨 E2E 4개 잡(시각 회귀 잡이 3D 성능도)·Lighthouse 수집 10개 잡(병렬)이 다시 씀. 토큰이 필요한 원격 캐시는 쓰지 않습니다.
- 문서만 바뀐 경우: `main`에 push할 때는 CI를 건너뛰고(`paths-ignore`), PR에서는 `정적 검사` 잡이 설치와 서식 검사(`bun run format:check`)만 합니다. `build`·`e2e` 잡은 웹 워크스페이스가 영향받지 않을 때만 건너뜁니다. 문서라도 `apps/web/`·`packages/` 안의 파일(예: `apps/web/public/3d/README.md`)이면 웹이 바뀐 것으로 보아 두 잡이 돕니다(`scripts/check.ts affected`). 필수 검사인 집계 잡 `required`(이름 `Lint · Format · Typecheck · Test`)는 늘 돌아, 건너뛴 것이 정상인 경우까지 가려 결과를 냅니다(필수 검사가 결과를 내야 병합할 수 있음). 이 잡의 이름은 `main` 보호 규칙에 걸려 있으므로 바꾸지 않습니다.
- 필수 검사 설계(E2E): 핵심 흐름은 `e2e/shop.spec.ts`(인트로 → 메인 → 쇼핑몰, 구매 흐름 담기 → 데모 손님 로그인 → 시험 결제 → 주문 상세, 관리자 주문 상태 변경, 손님의 관리 화면 차단)와 `e2e/offline.spec.ts`(바깥 요청 없이 모든 화면·구매·관리 흐름), `e2e/a11y.spec.ts`(axe·키보드)가 지킵니다. 로컬에서는 `bun run build` 뒤 `bun run test:e2e -- --project=chromium --project=offline`으로 돌립니다(macOS에서는 시각 회귀를 빼고 돌림).
- 필수 검사 판정(`ci.yml`의 `required` 잡, #79): `needs: [changes, static, build, e2e]`와 `if: always()`로 앞 잡이 실패하거나 건너뛰어도 늘 돌아 결과를 모읍니다.
  - `changes`와 `static`은 늘 `success`여야 합니다. `build`와 `e2e`는 웹이 바뀌었으면 `success`, 안 바뀌었으면 `skipped`여야 통과하고, 그 밖의 결과(`failure`·`cancelled` 등)는 실패입니다.
  - `e2e`는 matrix 네 잡(`chromium-1`·`chromium-2`·`offline`·`visual-perf`)의 결과를 하나로 묶은 값이라 시각 회귀·3D 성능이 실패해도 병합이 막힙니다. Lighthouse는 이 판정에 들어가지 않습니다.
  - matrix 잡 이름 `E2E(chromium-1)` 등은 필수 검사에 직접 걸지 않습니다. 웹이 안 바뀌면 `build`·`e2e` 잡이 건너뛰어져 matrix 이름이 만들어지지 않고, 필수 검사가 "대기"로 남아 문서만 바뀐 PR이 막히기 때문입니다.
  - 워크플로·보호 규칙은 대표가 직접 바꿉니다(#71).
- 실시간 서버 부하: `bun run load:realtime [초] [동시 연결]`(빈 포트에 서버를 띄워 autocannon, 로컬 전용. 운영 서버에 돌리지 않음)
