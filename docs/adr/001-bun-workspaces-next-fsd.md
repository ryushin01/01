# ADR-001: Bun workspaces 모노레포 위에 Next.js(FSD)와 PGlite를 쓴다

- 상태: 승인됨(공개 데모 배포는 [ADR-002](002-static-demo-cloudflare-pages.md)로 바뀜)
- 작성일: 2026-12-05

## 배경

01은 쇼핑몰 웹, 실시간 상담 서버, 상품·상담 규칙을 한 저장소에서 만드는 공개 포트폴리오입니다. 요건은 두 가지입니다. `.env` 없이 받아서 바로 실행되어 오프라인에서도 모든 화면이 떠야 하고, 공개 데모는 Vercel 서버리스에 올라가 상시 연결 서버를 둘 수 없습니다.

## 검토한 대안

1. 웹·서버·패키지를 저장소 여러 개로 나눔
2. npm/pnpm workspaces + 외부 Postgres(Neon 등)
3. Bun workspaces + 프로세스 안 PGlite(Postgres) + Drizzle

## 결정

Bun 1.4 workspaces(`apps/web`, `apps/realtime`, `packages/catalog`, `packages/consult`)에 Next.js 16(App Router), Biome(린트·서식), PGlite + Drizzle를 씁니다. 웹은 Feature-Sliced Design으로 나누고 Steiger가 층 규칙을 검사합니다. 린트·서식은 Prettier·ESLint 대신 Biome로 통일합니다.

## 이유

- 상품·상담 규칙(`packages/*`)을 웹과 실시간 서버가 같은 코드로 씁니다.
- PGlite는 외부 DB 없이 Postgres 문법 그대로 쓰고, 데모는 메모리에 시드를 넣어 시작하므로 clone → install → dev만으로 동작합니다.
- Bun은 설치·테스트·스크립트 실행을 한 도구로 처리하고, Biome는 린트와 서식을 한 번에 빠르게 돌립니다.
- FSD와 Steiger로 화면이 늘어도 의존 방향(`_app → _pages → widgets → features → entities → shared`)이 지켜집니다.

## 결과와 주의

- 서버리스 인스턴스마다 DB가 따로라 데모의 주문·세션은 쿠키로 인스턴스 사이를 잇습니다(`docs/DEVELOPMENT.md` 인증 절). 데모 데이터는 서버가 다시 시작되면 처음 상태로 돌아갑니다.
- 상시 연결 서버(Socket.IO·MQTT)는 서버리스에 올릴 수 없어 공개 데모의 상담은 브라우저 안 상담 봇이 대신합니다.
- PGlite의 WASM·데이터 파일 때문에 `next.config.ts`에서 `serverExternalPackages`로 번들에서 뺍니다.
- 운영처럼 쓰려면 `NEXT_PUBLIC_DEMO=0`과 `BETTER_AUTH_SECRET`이 필요합니다.

## 이후 변경

- 2026-12-06: 공개 데모는 Vercel 서버리스에서 서버 없는 정적 사이트(Cloudflare Pages)로 옮겼습니다([ADR-002](002-static-demo-cloudflare-pages.md)). 위 "결과와 주의"의 첫 두 항목(서버리스 인스턴스, 서버 메모리 시드)은 그때까지의 설명이고, 지금 데모의 계정·주문은 브라우저 데모 DB에 있습니다. 서버 모드(`NEXT_PUBLIC_DEMO=0`)의 PGlite + Drizzle 결정은 그대로입니다.
- 2026-12-08: 이펙트를 쓰는 방식을 [ADR-003](003-react-19-effect-patterns.md)으로 정했습니다.
