# ADR-002: 공개 데모를 서버 없는 정적 사이트(Cloudflare Pages)로 낸다

- 상태: 승인됨
- 작성일: 2026-12-06

## 배경

2026-12-06 Vercel 팀이 무료 사용량 초과로 일시 중지되어 공개 데모(`01-ryushin01.vercel.app`)가 402를 냈습니다. 무료로 옮길 곳을 찾았습니다. Cloudflare Workers 무료 요금제는 요청당 CPU 10ms·시작 1초·메모리 128MB인데, 거의 모든 요청이 Better Auth → PGlite를 거치고 `PGlite.create`와 쿼리 한 번에 CPU가 약 2.6초 들어 서버를 그대로 옮길 수 없었습니다.

## 검토한 대안

1. Workers(유료) 또는 상시 서버 호스트로 서버를 그대로 옮김: 비용이 듦.
2. 외부 Postgres(Neon 등) + Workers: 데모가 외부 서비스에 기대 오프라인 요건을 깨고, Better Auth 초기화도 CPU 한도에 걸림.
3. **공개 데모만 정적으로 내보내고 계정·주문을 브라우저에 둠(선택)**

## 결정

- 데모 모드(`NEXT_PUBLIC_DEMO`가 비었거나 `1`)는 `output: "export"`로 내보내 Cloudflare Pages(`01-shop-ryushin01`)에 올립니다. 계정·세션·주문은 브라우저 데모 DB(`shared/demo`, Valtio + localStorage + 서버와 같은 시드)에 둡니다.
- 서버 액션과 Better Auth 클라이언트 옆에 같은 이름의 `*.demo.ts`를 두고 데모 빌드가 먼저 고르게 합니다(`turbopack.resolveExtensions`). 요청을 읽는 라우트는 `route.server.ts`로 두어 서버 모드에서만 라우트가 됩니다(`pageExtensions`). 세션·DB를 읽던 화면은 같은 화면 컴포넌트를 두 모드가 함께 씁니다.
- 언어는 데모에서 빌드마다 하나로 정하고 영어판을 `/en`에 따로 내보냅니다.
- `NEXT_PUBLIC_DEMO=0`이면 지금까지와 같은 Better Auth + PGlite 서버로 빌드합니다.

## 결과

- 무료로, 서버 CPU 한도와 무관하게 모든 화면 축이 오프라인에서도 동작합니다.
- 데모 데이터는 브라우저마다 따로이며 다른 기기와 공유되지 않습니다. 관리자가 바꾼 주문 상태도 그 브라우저에서만 보입니다.
- 서버 모드 코드는 단위 테스트와 CI의 서버 빌드(`bun run check build`)로만 지키고, E2E는 공개 데모(정적)를 대상으로 돕니다.
