# 아키텍처

"어떻게 짰는가"보다 "왜 이렇게 나눴는가"를 적습니다. 폴더별 역할과 데이터는 [DEVELOPMENT.md](DEVELOPMENT.md), 흐름은 [sequence-diagrams.md](sequence-diagrams.md), 결정 기록은 [adr/](adr/001-bun-workspaces-next-fsd.md)에 있습니다.

## 구성

```
공개 데모: 브라우저 ── 정적 사이트(apps/web/out, Cloudflare Pages) · 브라우저 데모 DB(Valtio + localStorage)
서버 모드: 브라우저 ── Next.js 16(apps/web, next start) ── PGlite + Drizzle(프로세스 안 Postgres)
   │                      └─ Better Auth(쿠키 세션)
   └─(선택) Socket.IO·MQTT ws ── apps/realtime(Bun 서버) ── packages/consult 규칙
packages/catalog: 상품 48개·가격·추천(웹과 실시간 서버가 같은 코드)
```

- `apps/web`: 쇼핑몰·이벤트·상담·추천·결제·주문·관리 화면과 Server Action. 인트로(달 → 도시 → 매장)는 `/`에 주소로 오거나 새로 고칠 때마다 뜹니다.
- `apps/realtime`: Socket.IO(:4001)와 Aedes MQTT 브로커(ws :4002, tcp :1883). 공개 데모에는 올리지 않습니다.
- `packages/catalog`·`packages/consult`: 웹과 실시간 서버가 함께 쓰는 순수 규칙(상품·추천, 메시지 스키마·상담 봇).

## 라우트 지도

`apps/web/src/app/`의 라우트 파일은 아래 페이지 슬라이스(`src/_pages/<슬라이스>`)를 다시 내보내기만 합니다. `(site)`는 주소에 나타나지 않는 묶음 폴더입니다.

| 주소                                                       | 페이지 슬라이스  | 화면                                                |
| ---------------------------------------------------------- | ---------------- | --------------------------------------------------- |
| `/`                                                        | `home`           | 인트로·메인                                         |
| `/shop`                                                    | `shop`           | 상품 사진 벽                                        |
| `/shop/category/[category]`                                | `category`       | 카테고리별 상품 목록                                |
| `/shop/products/[slug]`                                    | `product`        | 상품 상세                                           |
| `/shop/search`                                             | `search`         | 상품 검색                                           |
| `/shop/wishlist`                                           | `wishlist`       | 찜 목록                                             |
| `/cart`                                                    | `cart`           | 장바구니                                            |
| `/checkout`                                                | `checkout`       | 결제(로그인 필요)                                   |
| `/orders`                                                  | `orders`         | 주문 목록(로그인 필요)                              |
| `/orders/[id]`                                             | `order-detail`   | 주문 상세·취소·교환·반품 신청                       |
| `/event`                                                   | `event`          | 이벤트 불꽃 무대                                    |
| `/event/[category]`                                        | `event-deals`    | 행성(카테고리)별 할인 목록                          |
| `/consult`                                                 | `consult`        | 상담                                                |
| `/recommend`                                               | `recommend`      | 추천                                                |
| `/login`·`/signup`                                         | `login`·`signup` | 로그인(데모 입장 버튼)·가입                         |
| `/admin`·`/admin/orders`·`/admin/products`·`/admin/region` | `admin`          | 관리(대시보드·주문·상품 재고·인트로 지역, 관리자만) |
| `/api/auth/[...all]`                                       | (`shared/auth`)  | Better Auth 핸들러(`route.server.ts`, 서버 모드만)  |

## 웹 앱 설계 원칙

- **FSD 층 규칙**: `_app → _pages → widgets → features → entities → shared`. 위 층만 아래 층을 가져오고, 슬라이스 밖에서는 공개 API(`index.ts`, 서버 전용은 `index.server.ts`)로만 가져옵니다. Steiger(`bun run lint:fsd`)가 검사합니다.
- **라우트는 얇게**: `src/app/`의 파일은 `_pages`를 다시 내보내기만 합니다. 한 화면에서만 쓰는 UI·Server Action·모델은 그 페이지 슬라이스에 두고, 두 곳 이상이면 `widgets`·`features`로 올립니다.
- **Server/Client 경계**: 서버에서 읽는 데이터(상품, 주문, 세션)는 서버 컴포넌트·Server Action에서 가져오고, 상호작용(장바구니, 3D, 폼)만 클라이언트 컴포넌트입니다. Chakra 테마(`createSystem`은 클라이언트 참조)는 서버 컴포넌트에서 가져오지 않고, 스타일은 `EmotionRegistry`가 `<head>`로 보냅니다.
- **데모/서버 분기(같은 공개 API, 빌드가 고름)**: 공개 데모(`NEXT_PUBLIC_DEMO`가 비었거나 `1`)는 `output: "export"`로 서버 없이 내보냅니다. 정적 내보내기는 서버 액션·요청을 읽는 라우트가 있으면 빌드가 실패하므로,
  - 서버 액션 파일(`place-order.ts`·`request-change.ts`·`update-status.ts`·`update-stock.ts`·`update-product.ts`·`demo-sign-in.ts`·`set-locale.ts`)과 Better Auth 클라이언트(`shared/auth/client.ts`) 옆에 같은 이름·같은 내보내기의 `*.demo.ts`(브라우저 데모 DB)를 두고, 데모 빌드가 그것을 먼저 고릅니다(`turbopack.resolveExtensions`). 화면 컴포넌트의 `import`는 그대로입니다.
  - 요청을 읽는 라우트(Better Auth 핸들러)는 `route.server.ts`로 두어 서버 모드에서만 라우트가 됩니다(`pageExtensions`).
  - 세션·DB를 읽던 서버 컴포넌트(주문·주문 상세·결제·관리·로그인)는 `isDemo`(빌드 때 박힘)로 갈라 데모에서는 같은 화면 컴포넌트(`*-view.tsx`)를 브라우저 데이터로 그리는 클라이언트 컴포넌트(`demo-*.tsx`)를 냅니다. `?sort=`·`?page=`는 데모에서 `useSearchParams`로 읽습니다.
  - 언어는 서버 모드가 쿠키로, 데모는 빌드마다 하나로 정하고(`DEMO_LOCALE`) 영어판을 `/en`(basePath)에 따로 내보냅니다.
  - `src/shared/config/build-modes.test.ts`가 서버 액션마다 `.demo` 짝이 있는지, 라우트 핸들러가 `route.server.ts`인지, 두 모드의 `next.config.ts` 값을 검사합니다.
- **클라이언트 상태**: Valtio 스토어입니다. 장바구니(`entities/cart/model/store.ts`), 찜·최근 본 상품(`features/wishlist`·`_pages/product/model/recent.ts`, 키 `01-wishlist`·`01-recent`)과 공개 데모의 브라우저 데모 DB(`shared/demo/store.ts`, `01-demo-db`·`01-demo-session`, zod로 검증, 없거나 깨지면 시드). 서버에서는 값을 바꾸지 않고 마운트 뒤에만 저장값(`01-cart`)을 읽어 hydration 경고를 피합니다. 서버 상태는 따로 캐시 라이브러리 없이 서버 컴포넌트가 직접 조회합니다.
- **입력 검증**: 폼·URL·저장소·소켓 메시지는 zod로 검증합니다. 브라우저에 실리는 스키마는 번들을 줄이려고 `zod/mini`(메서드 체인 대신 `check(…)`에 검사 함수를 넘기는 문법)로 씁니다. 금액은 서버가 상품 목록으로 다시 계산합니다.
- **3D 화면은 "캔버스 + 겹친 HTML"**: 이벤트 불꽃의 WebGL 캔버스와 스토어 사진 벽의 2D 캔버스는 장식으로 숨기고(`aria-hidden`), 누르는 것(할인 링크, 가운데 사진)은 그 위에 겹쳐 놓은 진짜 `<button>`·`<a>`입니다. 그리기 루프가 프레임마다 3D 좌표를 화면 좌표로 바꿔 요소를 옮기므로(`shared/lib/three`의 `toCanvasPoint`) 키보드·스크린 리더로도 같은 기능을 씁니다. 캔버스 크기 맞추기와 GPU 자원 해제도 같은 폴더의 `fitToCanvas`·`disposeStage`가 맡습니다.
- **이펙트 쓰는 방식**: 오래 도는 코드(그리기 루프, 스크롤 연출)가 최신 값을 읽을 때는 `useEffectEvent`, 요소가 있는 동안만 필요한 일은 ref 콜백의 정리 함수, 브라우저 조건은 `useSyncExternalStore`(`useMediaQuery`)를 씁니다([ADR-003](adr/003-react-19-effect-patterns.md)).
- **화면 전환**: 상품 카드와 상세의 그림에 같은 전환 이름을 붙여(`<ViewTransition name>`, `productImageTransitionName`) 카드를 누르면 그림이 이어집니다. 메인의 카테고리 카드 제목 → 카테고리 화면 제목, 이벤트 화면의 행성 목록 제목 → 할인 목록 배너 제목도 같은 방식으로 잇습니다. React는 화면 밖에 있는 요소의 짝은 잇지 않습니다. 장식이라 지원하지 않는 브라우저·동작 줄이기에서는 바로 바뀝니다.

## 데이터 흐름(주문)

흐름 그림은 [sequence-diagrams.md](sequence-diagrams.md)의 "주문"에 있습니다.

1. 장바구니(브라우저 저장) → 결제 폼(React Hook Form + zod) → `placeOrder`
2. 서버 모드: Server Action이 세션 확인 → 입력 재검증 → 금액 재계산(쿠폰 포함, `_pages/checkout/model/coupon.ts`의 `orderAmounts`) → 시험 결제 대행(`PaymentGateway`) → 승인되면 주문·품목·결제를 한 트랜잭션으로 저장
3. 공개 데모: `place-order.demo.ts`가 같은 순서(데모 세션 확인 → 재검증 → 상품 목록으로 금액 재계산 → 시험 결제)로 브라우저 데모 DB에 저장합니다. 주문 상세(`/orders/<번호>`)는 미리 만든 한 화면(`/orders/_`)이 받아(`_redirects`) 주소에서 번호를 읽습니다.

## 오프라인·데모 설계

네트워크가 없어도 모든 화면이 비거나 깨지지 않게 합니다.

- **데모 모드**: `NEXT_PUBLIC_DEMO`가 비면 켜지고 `0`일 때만 꺼집니다(정적 내보내기, 브라우저 데모 DB + 시드, 데모 입장 버튼 두 개, 관리 대시보드 시드, 데모 안내와 "데모 데이터 초기화"). 데모는 localStorage로, 서버 모드는 프로세스 안의 PGlite로 돌아 외부 DB가 필요 없습니다.
- **자원**: 글꼴(Chakra Petch·구름 산스·Albert Sans·Wanted Sans·Cinzel), 상품 이미지, 행성 셰이더, 얼굴 인식 모델(BlazeFace)과 TensorFlow.js가 모두 저장소 안에 있습니다. 외부 CDN·웹 폰트·지도 타일을 쓰지 않고, 카메라 영상은 브라우저 안에서만 처리합니다.
- **상담**: 서버 주소가 없거나 3초 안에 닿지 않으면 `role="status"`로 "○○ 서버에 연결할 수 없습니다"를 알리고, 빈 대화창 대신 데모 대화(질문 → 추천 답)를 보여 준 뒤 같은 규칙(`replyTo`)을 쓰는 브라우저 안 상담 봇이 이어서 답합니다.
- **결제·3D**: 결제는 네트워크를 쓰지 않는 시험 결제라 오프라인에서도 같습니다. WebGL이 없으면 3D 화면은 정적인 화면과 목록으로 대신합니다.
- **검사**: Playwright `offline` 프로젝트가 localhost 밖 요청을 모두 끊고 아래를 열어 내용, 오류 화면·끝나지 않는 로딩(`aria-busy`), 깨진 그림, 외부 요청, 페이지 오류, axe를 봅니다. 배포본은 `E2E_BASE_URL=https://01-shop-ryushin01.pages.dev bunx playwright test --project=offline`(그 주소 밖 요청을 끊음).
  - 모든 라우트: 인트로·메인, 스토어 사진 벽, 카테고리 6개·상품 상세, 이벤트·카테고리 할인 6개, 장바구니, 상담·데모 대화, 추천·결과, 로그인·가입, 404, 영어 화면
  - 데모 입장 두 가지: 손님(장바구니 → 시험 결제 → 주문 상세·목록), 관리자(대시보드·주문·상품)

## 품질 게이트

CI와 같은 검사를 `bun run check`가 돌립니다: Biome 린트·서식, Steiger, 타입 검사, Bun test(커버리지 기준), 빌드와 size-limit, Playwright(chromium·offline·시각 회귀·3D 성능), Lighthouse CI. 기준은 낮추지 않습니다.
