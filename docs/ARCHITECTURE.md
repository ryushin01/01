# 아키텍처

"어떻게 짰는가"보다 "왜 이렇게 나눴는가"를 적습니다. 폴더별 역할과 데이터는 [development.md](development.md), 결정 기록은 [adr/](adr/001-bun-workspaces-next-fsd.md)에 있습니다.

## 구성

```
브라우저 ── Next.js 16(apps/web, Vercel 서버리스) ── PGlite + Drizzle(프로세스 안 Postgres)
   │                      └─ Better Auth(쿠키 세션)
   └─(선택) Socket.IO·MQTT ws ── apps/realtime(Bun 서버) ── packages/consult 규칙
packages/catalog: 상품 48개·가격·추천(웹과 실시간 서버가 같은 코드)
```

- `apps/web`: 쇼핑몰·이벤트·상담·추천·결제·주문·관리 화면과 Server Action. 인트로(COURT ZERO)는 `/`에서 첫 방문에만 뜹니다.
- `apps/realtime`: Socket.IO(:4001)와 Aedes MQTT 브로커(ws :4002, tcp :1883). 공개 데모에는 올리지 않습니다.
- `packages/catalog`·`packages/consult`: 웹과 실시간 서버가 함께 쓰는 순수 규칙(상품·추천, 메시지 스키마·상담 봇).

## 웹 앱 설계 원칙

- **FSD 층 규칙**: `_app → _pages → widgets → features → entities → shared`. 위 층만 아래 층을 가져오고, 슬라이스 밖에서는 공개 API(`index.ts`, 서버 전용은 `index.server.ts`)로만 가져옵니다. Steiger(`bun run lint:fsd`)가 검사합니다.
- **라우트는 얇게**: `src/app/`의 파일은 `_pages`를 다시 내보내기만 합니다. 한 화면에서만 쓰는 UI·Server Action·모델은 그 페이지 슬라이스에 두고, 두 곳 이상이면 `widgets`·`features`로 올립니다.
- **Server/Client 경계**: 서버에서 읽는 데이터(상품, 주문, 세션)는 서버 컴포넌트·Server Action에서 가져오고, 상호작용(장바구니, 3D, 폼)만 클라이언트 컴포넌트입니다. Chakra 테마(`createSystem`은 클라이언트 참조)는 서버 컴포넌트에서 가져오지 않고, 스타일은 `EmotionRegistry`가 `<head>`로 보냅니다.
- **클라이언트 상태**: Valtio 장바구니 하나뿐입니다(`entities/cart/model/store.ts`). 서버에서는 값을 바꾸지 않고 마운트 뒤에만 저장값(`01-cart`)을 읽어 hydration 경고를 피합니다. 서버 상태는 따로 캐시 라이브러리 없이 서버 컴포넌트가 직접 조회합니다.
- **입력 검증**: 폼·URL·저장소·소켓 메시지는 zod로 검증합니다. 금액은 서버가 상품 목록으로 다시 계산합니다.

## 데이터 흐름(주문)

1. 장바구니(브라우저 저장) → 결제 폼(React Hook Form + zod) → `placeOrder` Server Action
2. 서버가 세션 확인 → 입력 재검증 → 금액 재계산 → 시험 결제 대행(`PaymentGateway`) → 승인되면 주문·품목·결제를 한 트랜잭션으로 저장
3. 데모에서는 서버리스 인스턴스마다 DB가 달라 최근 주문을 `zo_demo_orders` 쿠키에 함께 담고, 다른 인스턴스가 열 때 되살립니다.

## 오프라인·데모 설계

- `NEXT_PUBLIC_DEMO`가 비면 데모 모드입니다(메모리 PGlite + 시드, 데모 입장 버튼). 글꼴·이미지·셰이더는 모두 저장소 안에 있고 외부 CDN을 쓰지 않습니다.
- 상담은 서버 주소가 없거나 3초 안에 닿지 않으면 같은 규칙(`replyTo`)을 쓰는 브라우저 안 상담 봇으로 바뀝니다.
- WebGL이 없으면 3D 화면은 정적인 화면과 목록으로 대신합니다.

## 품질 게이트

CI와 같은 검사를 `bun run check`가 돌립니다: Biome 린트·서식, Steiger, 타입 검사, Bun test(커버리지 기준), 빌드와 size-limit, Playwright(chromium·offline·시각 회귀·3D 성능), Lighthouse CI. 기준은 낮추지 않습니다.
