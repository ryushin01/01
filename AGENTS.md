# 01 — 에이전트 작업 안내

이 저장소의 규칙입니다. 자세한 내용은 `README.md`, `docs/DEVELOPMENT.md`(개발), `docs/ARCHITECTURE.md`·`sequence-diagrams.md`·`API.md`·`INTEGRATION.md`·`DESIGN_SYSTEM.md`, `docs/adr/`(기술 결정), `DEPLOYMENT.md`·`docs/RUNBOOK.md`(배포·운영), `ROADMAP.md`, `SECURITY.md`, `docs/references.md`, `CHANGELOG.md`에 있습니다. `next dev`가 넣던 영어 안내 블록은 `apps/web/next.config.ts`의 `agentRules: false`로 꺼 두었습니다. Next.js 16은 학습 데이터와 API가 다를 수 있으니 코드를 쓰기 전에 `apps/web/node_modules/next/dist/docs/`의 안내를 읽고 지원 중단 안내를 따릅니다.

## 1. 프로젝트 개요

- 선글라스·슈트·넥타이·팔찌·반지·목걸이를 파는 가상 패션 쇼핑몰 01(제로원)입니다. 상품·주문·계정은 모두 가상입니다.
- 화면 축: 인트로(`/`) · 쇼핑몰(`/shop`, 상품·장바구니·결제·주문) · 이벤트(`/event`) · 상담(`/consult`) · 추천(`/recommend`) · 관리(`/admin`)
- 운영(공개 데모): https://01-shop-ryushin01.pages.dev/ (Cloudflare Pages 정적 사이트, 영어판 `/en`) · 로그인 화면의 "손님으로 둘러보기"·"관리자로 둘러보기"
- 화면 레퍼런스(사용 허락 받음): 인트로 Jordan Brand Court Zero(COURT ZERO), 메인 `/` LokAI, 이벤트 Astral Frontier, 쇼핑몰 Window to Mars(`docs/references.md`)

## 2. 기술 스택과 구조

- Bun 1.4 workspaces: `apps/web`(Next.js 16, React 19.3, Chakra UI 3, React Hook Form, Valtio, next-intl, next-themes, react-icons, three.js, TensorFlow.js(BlazeFace, 선글라스 가상 착용), Better Auth, PGlite + Drizzle), `apps/realtime`(Socket.IO + Aedes MQTT 브로커), `packages/catalog`(상품·가격·추천), `packages/consult`(상담 스키마·봇 규칙). TypeScript 7.
- 클라이언트 상태는 Valtio입니다. 장바구니(`entities/cart/model/store.ts`)와 공개 데모의 브라우저 데모 DB(`shared/demo/store.ts`, 키 `01-demo-db`·`01-demo-session`), 찜·최근 본 상품(`features/wishlist`·`_pages/product/model/recent.ts`, 키 `01-wishlist`·`01-recent`, `shared/lib/storage`의 `createSlugListStore`, 저장소 동기화는 장바구니와 함께 `createStorageSync`)이 `proxy` 스토어이고 `useCart()`·`useDemoDb()`(`useSnapshot`)로 읽습니다. 저장 키 `01-cart`·형식을 유지하며, 서버에서는 값을 바꾸지 않고 마운트 뒤에만 저장값을 읽습니다. 새 상태도 클라이언트 전용으로만 둡니다.
- 웹은 Feature-Sliced Design입니다. 층 순서 `_app → _pages → widgets → features → entities → shared`, 슬라이스 밖에서는 공개 API(`index.ts`, 서버 전용은 `index.server.ts`)로만 가져옵니다. Steiger가 검사합니다.
- `src/app/`의 라우트 파일은 `_pages`를 다시 내보내기만 합니다. 한 화면에서만 쓰는 UI·Server Action·모델은 그 페이지 슬라이스에 두고, 두 곳 이상에서 쓰면 `widgets`·`features`로 올립니다.
- 상품은 코드(`packages/catalog/src/products.ts`)에 있고, 이미지는 렌더 스튜디오가 만든 `apps/web/public/products/<slug>.webp`입니다. 상품의 `render` 값을 바꾸면 `bun run --filter @01/web products:render <slug>`로 다시 만듭니다.
- 데모/서버 분기: 공개 데모(`NEXT_PUBLIC_DEMO`가 비었거나 `1`)는 정적 내보내기(`out/`)라 서버 액션·요청을 읽는 라우트를 쓸 수 없습니다. 서버 액션(`"use server"`)이나 서버에 기대는 클라이언트 모듈을 새로 만들면 같은 이름·같은 내보내기의 `*.demo.ts`(브라우저 데모 DB)를 옆에 두고(데모 빌드가 먼저 고름, `turbopack.resolveExtensions`), 요청을 읽는 라우트 핸들러는 `route.server.ts`로 둡니다(서버 모드에서만 라우트). 세션·DB를 읽는 화면은 `isDemo`로 갈라 같은 화면 컴포넌트를 브라우저 데이터로 그립니다. `src/shared/config/build-modes.test.ts`가 검사합니다. 동적 라우트는 데모에서만 `generateStaticParams`를 둡니다(서버 모드에 두면 요청 때 쿠키를 읽어 500).
- DB 스키마(`apps/web/src/shared/db/schema.ts`)를 바꾸면 `bun run --filter @01/web db:generate`로 `drizzle/`과 `migrations.gen.ts`를 함께 만들어 커밋합니다.
- Chakra 테마(`shared/ui/theme.ts`)는 서버 컴포넌트에서 가져오지 않습니다(`createSystem`이 클라이언트 참조라 서버에서 실패). 스타일은 `EmotionRegistry`가 `<head>`로 보냅니다.
- 이펙트는 React 19.3 방식으로 씁니다(`docs/adr/003-react-19-effect-patterns.md`): 이펙트·그리기 루프 안에서 최신 값을 읽을 때는 `useEffectEvent`, 요소가 있는 동안만 필요한 일은 ref 콜백의 정리 함수, 미디어 쿼리는 `shared/lib`의 `useMediaQuery`·`useReducedMotion`, 리스너 묶음은 `AbortController`. 렌더 중에 ref 값을 바꾸지 않습니다.
- three.js 화면(쇼핑몰 행성·지형 지도·이벤트 행성)은 `shared/lib/three`의 `fitToCanvas`·`toCanvasPoint`·`disposeStage`를 씁니다. 캔버스는 장식이고 조작 요소는 그 위에 겹친 HTML입니다. 행성은 `apps/web/public/3d/<자리>.glb|.gltf`를 넣으면 glTF 모델로 바뀝니다(`readModelFiles`·`attachModel`, `docs/3D_MODELS.md`).
- 화면 전환: 상품 카드(`ProductCard`)와 상세 그림(`ProductImage`)이 같은 `<ViewTransition name>`(`productImageTransitionName`)을 씁니다. 메인 카테고리 카드 제목 → 카테고리 제목(`categoryTitleTransitionName`), 이벤트 행성 목록 → 할인 배너 제목(`dealTitleTransitionName`)도 같은 방식입니다. 한 화면에 같은 상품 카드가 두 번 나올 수 있으면 한쪽에 `morph={false}`를 줍니다.

## 3. 설치·개발 명령

- `bun install` → `bun run dev:web`(http://localhost:3000). `NEXT_PUBLIC_DEMO`가 비면 데모 모드(정적 내보내기, 브라우저 데모 DB·시드, 데모 입장 버튼, 한국어만. 영어는 `DEMO_LOCALE=en`)이고 `0`일 때만 끕니다(서버 모드: Better Auth + 파일 PGlite, 운영은 `BETTER_AUTH_SECRET` 필요, `next start`). 정적 결과는 `bun run build` → `bun run preview`.
- 실시간 상담 서버: `bun run dev:realtime`(Socket.IO :4001, MQTT ws :4002, tcp :1883) + `NEXT_PUBLIC_REALTIME_URL`·`NEXT_PUBLIC_MQTT_URL`
- 환경 변수(이름만, `.env.example`): `NEXT_PUBLIC_DEMO`, `DEMO_LOCALE`(빌드 스크립트가 넣음), `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `PGLITE_DATA_DIR`, `ADMIN_EMAILS`, `NEXT_PUBLIC_REALTIME_URL`, `NEXT_PUBLIC_MQTT_URL`
- 오프라인: `.env` 없이 clone → install → dev/build만으로 모든 화면이 시드와 함께 뜹니다. 글꼴·이미지·텍스처는 저장소 안에 있고, 상담 서버가 없거나 3초 안에 닿지 않으면 `role="status"`로 "연결할 수 없음"을 알리고 데모 대화와 브라우저 안 상담 봇으로 대신합니다. 배포본 검사는 `E2E_BASE_URL=<주소> bunx playwright test --project=offline`. 외부 의존을 새로 늘리면 대체 방식과 `offline` E2E를 함께 둡니다.

## 4. 검사·테스트 명령

| 명령                   | 내용                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------ |
| `bun run lint`         | Biome 린트(a11y 포함) + Steiger(FSD)                                                                   |
| `bun run format:check` | Biome 서식                                                                                             |
| `bun run lint:css`     | Stylelint(CSS 모듈)                                                                                    |
| `bun run analyze`      | 번들 분석(`ANALYZE=true` webpack 빌드, `apps/web/.next/analyze/`)                                      |
| `bun run typecheck`    | 워크스페이스마다 `tsc --noEmit`(웹은 `next typegen` 먼저)                                              |
| `bun run test`         | Bun test: 단위·컴포넌트(happy-dom + Testing Library)·실시간 서버 통합                                  |
| `bun run build`        | 웹 빌드(데모: 정적 `out/` 한국어·`/en`, `NEXT_PUBLIC_DEMO=0`: 서버)                                    |
| `bun run test:e2e`     | 정적 데모(`out/`, Pages처럼 띄움)로 Playwright: `chromium`(흐름·axe·키보드), `offline`(바깥 요청 차단) |
| `bun run check`        | CI와 같은 검사 전부(`static`·`build`(서버·정적 둘 다)·`e2e`·`perf` 단계, 바뀐 워크스페이스만)          |

- 완료 기준: `bun run check`가 통과해야 합니다. CI(`.github/workflows/ci.yml`)도 이 스크립트를 단계별 잡으로 부릅니다. 커버리지 기준(`scripts/coverage-thresholds.json`), 번들 예산(`apps/web/.size-limit.js`), Lighthouse 기준(`apps/web/lighthouserc.json`), 3D 성능 기준(`apps/web/e2e/perf-budgets.json`)은 낮추지 않습니다. 시각 회귀 기준 이미지는 Linux CI 결과물로만 바꿉니다. 이 저장소는 공개라 Actions가 돌지만, 막히면 같은 검사를 로컬에서 돌려 통과하면 병합합니다.
- 테스트 원칙(Testing Library): 사용자가 보는 동작을 검사하고 요소는 역할·이름(`getByRole`)으로 찾습니다. 버그를 고치면 고치기 전에 실패하는 테스트를 함께 넣습니다.

## 5. 코드 스타일

- 커밋 전에 Husky + lint-staged가 바뀐 파일에 Biome(`biome check --write`)와 Stylelint(CSS)를 돌립니다.
- Biome(`biome.json`): 너비 100, 큰따옴표, 세미콜론, trailing comma all, import 정리. `emotion-registry.tsx`(Emotion이 만든 CSS)와 `shared/seo/json-ld-script.tsx`(이스케이프한 JSON-LD)만 `noDangerouslySetInnerHtml`을 끕니다.
- TypeScript strict(`noUncheckedIndexedAccess` 포함). `any`·`as` 단언·`@ts-ignore`를 피하고, 외부 입력(폼·URL·저장소·소켓 메시지)은 zod로 검증합니다(브라우저에 실리는 코드는 `zod/mini`: `z.string().check(z.minLength(2))`, `z.optional(…)`).
- 접근성(WCAG 2.2·KWCAG 2.2): 네이티브 요소, 대비 4.5:1, `:focus-visible`, 조작 크기 24px 이상(주요 버튼 44px), 입력칸 레이블과 `aria-invalid`·`aria-describedby`, 오류 요약 `role="alert"`, 바뀌는 안내 `role="status"`, 본문 바로가기, 페이지별 `<title>`. 3D 캔버스는 장식으로 숨기고 같은 기능을 버튼·링크·목록으로 둡니다. "동작 줄이기"를 존중합니다.
- 화면 문구는 `shared/i18n/messages/ko.ts`(기준)와 `en.ts`에 함께 넣습니다.
- 주석: 소스에는 신입 프론트엔드 개발자가 읽을 수 있는 설명 주석이 있습니다(파일 머리말 + 줄 위에 "왜"). 새로 쓰는 주석은 의미 있는 줄에만 달고(뻔한 줄 생략), 데이터·생성 파일은 맨 위 설명만 둡니다. 기존 주석은 그대로 둡니다. 코드를 고치면 그 줄의 주석도 함께 고칩니다. JSX 자식 자리는 `{/* */}`, 속성 줄과 `return (` 바로 아래는 `//`(`docs/DEVELOPMENT.md` "주석").

## 6. Git·PR

- GitHub Flow: `main`에 직접 커밋·푸시하지 않고 최신 `main`에서 `feat/…`, `fix/…`, `docs/…` 등 브랜치를 만들어 PR로만 병합합니다. PR 본문에 무엇·왜·검사 결과를 적습니다.
- 커밋: Conventional Commits `<타입>: <한국어 요약>`, 버전을 올리는 커밋은 요약 뒤에 `x.y.z`를 붙입니다(예: `feat: 패션 쇼핑몰 01 첫 버전 1.0.0`). 본문은 `-` 목록.
- 기여자는 ryushin01만 남깁니다. 작성자는 `ryushin0 <141554987+ryushin01@users.noreply.github.com>`, 이 저장소는 백엔드 코드(인증·DB·실시간 서버)가 있어 끝에 `Co-Authored-By: <실제로 작업한 모델> <noreply@anthropic.com>`(모델 이름은 고정하지 않고 그 커밋을 만든 모델로 적음, 예: `Claude Fable 5.2`) 한 줄만 넣습니다. Actions가 커밋하면 작성자를 ryushin01로 둡니다. Dependabot PR은 같은 변경을 ryushin01 커밋으로 다시 만들어 병합합니다.
- 버전: SemVer. 루트와 모든 워크스페이스 `package.json`의 `version`, README 배지를 같이 맞춥니다. 문서만 바뀐 PR은 버전을 올리지 않습니다.
- 변경 기록: Keep a Changelog, `## x.y.z - YYYY-MM-DD` 아래 추가·변경·수정·제거. 병합은 squash, CI가 통과하면 바로 병합(CodeRabbit은 기다리지 않음).

## 7. 배포·릴리스

- Cloudflare Pages 프로젝트 `01-shop-ryushin01`(정적 사이트). `main`에 병합되면 `.github/workflows/deploy.yml`이 `bun run deploy`(= `BETTER_AUTH_URL=https://01-shop-ryushin01.pages.dev`로 정적 빌드 → `wrangler pages deploy out --branch main`)로 올립니다(저장소 시크릿 `CLOUDFLARE_API_TOKEN`·`CLOUDFLARE_ACCOUNT_ID`, 없으면 실패. `production` 환경은 `main`에서만). 이 Mac에서도 같은 명령으로 올릴 수 있습니다(wrangler OAuth). 보안 헤더는 빌드가 만든 `out/_headers`, 주문 번호 주소는 `out/_redirects`입니다. 2026-12-06 Vercel 팀 일시 중지로 옮겼습니다(옛 `01-ryushin01.vercel.app`).
- 공개 데모는 서버가 없어 상담은 브라우저 안 상담 봇입니다. 실시간 서버를 따로 띄우면 두 `NEXT_PUBLIC_*` 주소만 넣으면 됩니다.
- 배포 뒤 운영 주소가 200이고 보안 헤더가 붙는지, `E2E_BASE_URL=https://01-shop-ryushin01.pages.dev bunx playwright test --project=offline`이 통과하는지 확인합니다.
- 릴리스: 병합 뒤 태그·GitHub 릴리스 `vX.Y.Z`(제목도 같음), 대상은 병합 커밋 전체 SHA, 본문은 CHANGELOG의 해당 절. 그 뒤 `bash ~/Documents/Archive/Backup/backup.sh`, 보관함 `01_Projects/01/01 v1.0.0 고도화 계획.md`에 진행 기록, 소개가 바뀌면 프로필 `ryushin01/ryushin01` README 표 갱신.
- 화면이 바뀌면 README 스크린샷(`docs/images/`)을 다시 찍습니다: `bun run build` → `bun run --filter @01/web preview --port 3920` → `bun run --filter @01/web screenshots`. 흐름이 바뀌면 `docs/sequence-diagrams.md`도 고칩니다.

## 8. 보안·주의사항

- 비밀값·`.env*`(`.env.example` 제외)를 커밋하지 않고, 비밀값을 `NEXT_PUBLIC_*`에 넣지 않습니다. 서버 모드 운영에는 `BETTER_AUTH_SECRET`이 꼭 있어야 합니다.
- 결제는 시험 결제만 있습니다. 실제 결제 대행 키는 서버 환경 변수에만 두고, 금액은 서버(공개 데모는 `place-order.demo.ts`도 같은 규칙)에서 상품 목록으로 다시 계산합니다.
- 데모 계정 비밀번호는 코드에 공개되어 있으므로 공개 데모(브라우저 데모 DB)에서만 씁니다. 데모에서 가입한 비밀번호는 브라우저에 SHA-256 해시로만 둡니다.
- 실존 브랜드의 상표·제품명·제품 사진을 쓰지 않습니다. 새 그림·텍스처는 직접 만들거나 퍼블릭 도메인·CC0만 쓰고 README 출처에 적습니다. 로고는 아는 디자이너가 선물한 것(사용 허락)이며 출처를 바닥글·README·`docs/references.md`에 둡니다. 로고 원본을 바꾸면 `bun run --filter @01/web brand`로 로고 SVG·파비콘·OG 이미지를 다시 만듭니다.
- `next/image`는 최적화를 끄고(`unoptimized`) 미리 줄인 WebP를 씁니다(정적 내보내기에는 이미지 최적화 서버가 없음).
- 먼저 묻기: 새 런타임 의존성, 빌드·배포 설정(`next.config.ts`, `scripts/build.ts`, 워크플로) 변경. 절대 금지: `biome-ignore`·`--no-verify`로 검사 우회, `main` 직접 푸시.
- 서버·DB를 바꾸는 PR(`apps/web/src/shared/db/`, `apps/web/drizzle/`, `migrations.gen.ts`, `apps/realtime`)은 배포 전 대표 승인 대상입니다. 무인으로 병합·배포하지 않고, 마이그레이션 절차와 되돌리는 방법은 `DEPLOYMENT.md` "DB 마이그레이션"을 따릅니다.
- 상태(CI·배포·릴리스·주소)는 명령 결과(`gh run`, `curl` 등)로 확인한 것만 말합니다.

## 9. 공통 규칙

규칙은 3계층입니다. 1층 전역(`~/.claude/CLAUDE.md`, OpenCode는 `~/.config/opencode/AGENTS.md`로 같은 파일) → 2층 ryushin01 공통(`~/Documents/GitHub/CLAUDE.md`, Claude Code만 읽음) → 3층 이 파일. 충돌하면 이 파일이 우선합니다. 2층을 읽지 못하는 도구를 위해 핵심을 요약합니다.

- 답변·커밋·PR·문서는 한국어로 씁니다.
- 허락을 묻지 않고 끝까지 진행한 뒤 결과를 한 번에 보고합니다. 비용·비밀값 생성·디자인 결정·되돌리기 어려운 일·다른 조직 저장소에 공개로 글 올리기는 진행 전에 보고하고 결정을 받습니다.
- 사용자의 진행 중인 작업을 보호합니다. 로컬에 커밋하지 않은 변경이나 원격에 없는 브랜치가 있으면 `git worktree add`로 따로 작업하고 끝나면 지웁니다.
- 기여자는 ryushin01만 남깁니다(6절).
- 이 저장소는 Cloudflare Pages(정적)로 배포합니다(Vercel 하루 100회 한도와 무관). 사용자가 배포일을 정하면 그 전에는 PR만 올려 둡니다.
- 공개 데모에 실제 DB 접속 정보·유료 API 키·로컬 `.env` 값을 넣지 않고, 데모 모드가 꺼지면 원래 동작이 그대로여야 합니다.
- 다른 세션에 보내는 공지는 ryushin01 그룹 세션에만 보냅니다.

## 10. 결정·WBS

- 질문·답·결정 전문은 [`docs/DECISIONS.md`](docs/DECISIONS.md)에 남기고, 핵심 결정만 아래에 한 줄로 더합니다.
- 작업 분해는 파트별 [`docs/wbs/`](docs/wbs/README.md)에 씁니다.

### 결정

- 아직 없음

## 대표 결정 사항

- 2026-12-25 > 1. 01의 main 필수 검사에 E2E를 묶으려면 보호 경로인 `.github/workflows/ci.yml`을 고쳐야 합니다. 이 파일을 누가 바꿀까요? (권장: 대표가 댓글의 초안을 직접 넣고, 팀원은 문서와 검증을 맡음) → (권장) 대표가 댓글의 초안을 `ci.yml`에 직접 넣는다. 팀원은 `docs/DEVELOPMENT.md` 갱신과 AC2·AC3·AC5 검증을 맡는다. 보호 규칙은 그대로 둔다 (#79)
- 2026-12-25 > 1. `ci.yml` 패치를 main에 병합하셨나요? 권장안대로 대표가 직접 넣기로 했는데 아직 main에 없습니다. `/승인`만으로는 파일이 바뀌지 않으니, 댓글의 패치를 PR로 병합한 뒤 승인해 주세요. → (권장) 댓글의 패치를 PR로 올려 main에 병합했다 (#79)
