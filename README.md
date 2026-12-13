# 01 (제로원) - 궤도 위의 패션 편집숍

[![CI](https://github.com/ryushin01/01/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ryushin01/01/actions/workflows/ci.yml)
![version](https://img.shields.io/badge/version-1.17.0-e0692a)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![Bun](https://img.shields.io/badge/Bun-1.4-f9f1e1?logo=bun&logoColor=black)

선글라스·슈트·넥타이·팔찌·반지·목걸이를 파는 가상의 패션 쇼핑몰입니다. 붉은 HUD 원이 그려지는 첫 방문 인트로(COURT ZERO)와 스크롤로 펼쳐지는 메인, 휠을 내리면 열리는 행성 이벤트, 실시간 상담(Socket.IO·MQTT), 시험 결제, 스타일 추천, 관리 대시보드까지 한 저장소(Bun workspaces)에 담았습니다.

**[데모 바로 보기](https://01-shop-ryushin01.pages.dev/)** · 로그인 화면에서 **손님으로 둘러보기** 또는 **관리자로 둘러보기**를 누르면 가입 없이 들어갑니다. 공개 데모는 서버 없이 정적으로 내보낸 사이트(Cloudflare Pages)이고, 계정·로그인·주문은 이 브라우저(localStorage)에만 남습니다(새로 고쳐도 유지, 위 안내 띠의 "데모 데이터 초기화"로 처음 상태). 영어판은 `/en` 아래에 있습니다.

> **프로젝트 상태:** 실제 서비스 런칭을 가정해 다듬은 **포트폴리오 프로젝트**입니다(지금 버전은 위 배지와 [CHANGELOG.md](CHANGELOG.md)). 상품·주문·계정은 모두 가상이며, 결제는 실제 키 없이 시험 모드로만 동작합니다. 실존 브랜드의 상표·제품명·제품 사진은 쓰지 않았고, 상품 이미지는 직접 모델링한 3D 렌더입니다.

## 목차

- [핵심 화면](#핵심-화면)
- [주요 기능](#주요-기능)
- [기술 스택](#기술-스택)
- [시작하기](#시작하기)
- [프로젝트 구조](#프로젝트-구조)
- [문서](#문서)
- [출처](#출처)

## 핵심 화면

| 인트로(첫 방문)                                                                                                                          | 메인                                                                                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| ![붉은 원 HUD와 가운데를 가르는 흰 선 위에 COURT ZERO 글자, 아래 육각 START 버튼, 하단에 연출 건너뛰기와 01 소개](docs/images/intro.png) | ![큰 01 제목과 픽셀 번개 장식, 왼쪽 아래 끌어 볼 수 있는 01 상담 창, 오른쪽 아래 슬로건과 쇼핑몰 둘러보기 버튼](docs/images/home.png) |

| 쇼핑몰 첫 화면                                                                                                                                | 행성 지도                                                                                                         |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| ![왼쪽 모서리 꺾쇠 패널에 LIVE FROM PLANET 01, 제목, 수치 네 개, 행성 탐사 버튼. 오른쪽에 궤도선이 감긴 주황 행성](docs/images/shop-hero.png) | ![화성 같은 지형 위 착륙 지점 표식. 반지 구역을 골라 오른쪽에 반지 상품 네 개가 보인다](docs/images/shop-map.png) |

| 이벤트 첫 화면                                                                          | 이벤트 행성 지도                                                                                                                                                         |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ![어느 행성이 당신을 부르나요 제목 아래 큰 파란 원반 행성](docs/images/event-intro.png) | ![점선 궤도로 이어진 여섯 행성과 조준선, 왼쪽 위 풀색 점선 리더 수치, 오른쪽 위 큰 02/06 번호, 테일러리온 행성에 올려 뜬 사진·소개 정보 카드](docs/images/event-map.png) |

| 카테고리 할인 목록                                                                                      | 상품 상세                                                                                                  |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| ![위에 넥타이 최대 40% 할인 배너, 가운데 할인 상품 카드, 아래 페이지 이동](docs/images/event-deals.png) | ![아이보리 캣아이 선글라스 3D 렌더와 가격, 소재, 장바구니 담기, 카메라로 써 보기](docs/images/product.png) |

| 결제                                                                             | 실시간 상담                                                                               |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| ![배송 정보와 결제 수단, 시험 카드 안내가 있는 주문서](docs/images/checkout.png) | ![상담 봇이 결혼식 하객 넥타이를 추천하고 상품 링크를 보여 준다](docs/images/consult.png) |

| 스타일 추천                                                                                                           | 관리 대시보드                                                                                                             |
| --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| ![예산과 카테고리를 고르는 설문 아래에 추천 결과 8개(목걸이·넥타이·반지 카드와 추천 이유)](docs/images/recommend.png) | ![30일 매출·주문·평균 주문 금액·구매 고객 카드와 일별 매출 선 그래프, 카테고리별 매출 막대 그래프](docs/images/admin.png) |

스크린샷은 `bun run --filter @01/web screenshots`로 다시 찍습니다([docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)).

### 데모 둘러보기

| 화면 축   | 주소                             | 들어가는 방법                                                                                           |
| --------- | -------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 메인      | `/`                              | 첫 방문은 COURT ZERO 인트로(약 4초, 건너뛰기 가능) 뒤 메인. 메뉴·카드·바닥 메뉴로 모든 화면 축에 들어감 |
| 쇼핑몰    | `/shop`                          | **행성 탐사** → 지도에서 착륙 지점 고르기                                                               |
| 검색·찜   | `/shop/search`, `/shop/wishlist` | 머리글의 돋보기·하트 아이콘                                                                             |
| 이벤트    | `/event`                         | 휠을 내려 행성 지도 열기 → 행성 누르기 → `/event/<카테고리>`                                            |
| 상담      | `/consult`                       | 메시지를 보내거나 자주 묻는 질문 누르기                                                                 |
| 추천      | `/recommend`                     | 자리·스타일·예산 고르기                                                                                 |
| 결제·주문 | `/checkout`, `/orders`           | `/login`에서 **손님으로 둘러보기**                                                                      |
| 관리      | `/admin`                         | `/login`에서 **관리자로 둘러보기**                                                                      |

- 시험 결제: 승인 `4242 4242 4242 4242`, 거절 `4000 0000 0000 0002`, 유효기간은 미래 날짜, CVC는 아무 세 자리. 계좌이체·간편결제는 늘 승인됩니다.
- 데모 데이터: 처음 열면 이 브라우저에 시드(데모 계정 2개, 가상 손님 10명, 지난 30일 주문 72건)를 저장합니다. 새로 고쳐도 남고, 화면 위 안내 띠의 **데모 데이터 초기화**를 누르면 처음 상태로 돌아갑니다.

## 주요 기능

- 상품 48개(카테고리 6개 × 8개) 목록·정렬·가격대·스타일 거르기·검색·상세(그림 크게 보기·원래 크기 800px), 찜·최근 본 상품(브라우저 저장), 장바구니(브라우저 저장), 주문서 검증, 쿠폰(데모 코드 WELCOME10·ZERO01), 시험 결제(승인·거절), 주문 내역·상세, 주문 취소(보내기 전)·교환 반품 신청(배송 완료 뒤)
- 데모 계정 로그인과 이메일 가입·로그인, 관리자만 보이는 대시보드(직접 그린 SVG 차트, 7·30·90일)·주문 상태 변경·주문 CSV 내려받기·상품 판매량·재고 편집. 공개 데모는 브라우저 데모 DB로, 서버 모드(`NEXT_PUBLIC_DEMO=0`)는 Better Auth + PGlite로 같은 화면이 동작합니다.
- 실시간 상담: 로컬에서 `apps/realtime`을 켜면 Socket.IO 또는 MQTT(Aedes 브로커)로, 공개 데모에서는 브라우저 안 상담 봇으로 같은 규칙의 답을 받습니다.
- 스타일 추천(자리·스타일·예산·함께 매치), 상품 상세의 "함께 하면 좋은 상품"
- 선글라스 가상 착용: 선글라스 상품의 **카메라 켜고 써 보기**를 누르면 얼굴의 두 눈 위치를 찾아 그 상품의 선글라스를 씌워 보여 줍니다(영상은 브라우저 안에서만 처리)
- 상품 카드를 누르면 상품 그림이 상세 화면의 자리로 커지며 이어집니다(화면 전환을 지원하는 브라우저)
- 한국어·영어 전환(next-intl), 어두운·밝은 화면(next-themes), "동작 줄이기" 설정 존중

### 안 되는 것(데모의 한계)

- 실제 결제·배송·이메일 발송은 없습니다. 결제 대행 연결부(`PaymentGateway`)만 있고 지금은 시험 결제만 구현했습니다.
- 공개 데모(정적 사이트)는 서버가 없어 Socket.IO·MQTT 서버 대신 브라우저 안 상담 봇이 답합니다. 상담원(사람) 연결은 안내 문구만 있습니다.
- 데모 데이터는 이 브라우저에만 남아 다른 기기·브라우저와 공유되지 않습니다(관리자가 바꾼 주문 상태도 그 브라우저에서만 보임).

## 기술 스택

| 영역            | 사용                                                                                                                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 런타임·모노레포 | Bun 1.4, Bun workspaces(`apps/web`, `apps/realtime`, `packages/catalog`, `packages/consult`)                                                                                   |
| 웹              | Next.js 16(App Router), React 19.3(`<ViewTransition>`, `useEffectEvent`), TypeScript 7, Chakra UI 3, React Hook Form + Zod, Valtio, next-intl, next-themes, react-icons, Lenis |
| 3D              | three.js(절차적 행성 셰이더, 지형 지도, 상품 렌더 스튜디오)                                                                                                                    |
| AI              | TensorFlow.js + BlazeFace(선글라스 가상 착용, 브라우저 안 얼굴 인식)                                                                                                           |
| 인증·DB         | 공개 데모: 브라우저 데모 DB(Valtio + localStorage). 서버 모드: Better Auth(이메일·비밀번호), PGlite + Drizzle ORM                                                              |
| 실시간          | Socket.IO, Aedes(MQTT 브로커), MQTT.js(브라우저 MQTT over WebSocket)                                                                                                           |
| 품질            | Biome(린트·서식, 접근성 규칙), Stylelint(CSS), Husky + lint-staged(커밋 전 검사), Steiger(FSD 구조), Bun test + Testing Library(happy-dom), Playwright + axe                   |
| 글꼴            | 쇼핑몰 Chakra Petch(영문)·구름 산스(한글), 관리 Albert Sans(영문)·Wanted Sans(한글), Oxanium(이벤트 HUD)                                                                       |

## 시작하기

```bash
bun install
bun run dev:web                 # http://localhost:3000(.env 없으면 데모 모드: 데모 입장 버튼·시드)
# 데모 모드를 끄고 파일 DB(.pglite)로 쓰려면
NEXT_PUBLIC_DEMO=0 BETTER_AUTH_SECRET=<32자 이상> bun run dev:web
```

실시간 상담 서버까지 함께 켜려면:

```bash
bun run dev:realtime            # Socket.IO :4001, MQTT(ws) :4002, MQTT(tcp) :1883
# apps/web/.env.local
NEXT_PUBLIC_REALTIME_URL=http://localhost:4001
NEXT_PUBLIC_MQTT_URL=ws://localhost:4002
```

| 명령                                       | 내용                                                      |
| ------------------------------------------ | --------------------------------------------------------- |
| `bun run lint`                             | Biome 린트 + Steiger(FSD)                                 |
| `bun run format:check`                     | Biome 서식                                                |
| `bun run lint:css`                         | Stylelint(CSS 모듈)                                       |
| `bun run analyze`                          | 번들 분석(`ANALYZE=true`, 결과 `apps/web/.next/analyze/`) |
| `bun run typecheck`                        | 모든 워크스페이스 `tsc --noEmit`(TypeScript 7)            |
| `bun run test`                             | 단위·컴포넌트·실시간 서버 통합 테스트(Bun test)           |
| `bun run build`                            | 웹 빌드(데모: 정적 `out/`, `NEXT_PUBLIC_DEMO=0`: 서버)    |
| `bun run preview`                          | 정적 데모 `out/`을 Pages처럼 띄움(`--filter @01/web`)     |
| `bun run deploy`                           | 정적 데모를 Cloudflare Pages에 배포(이 Mac, `wrangler`)   |
| `bun run test:e2e`                         | 정적 데모로 E2E(흐름·axe·키보드·동작 줄이기·오프라인)     |
| `bun run check`                            | CI와 같은 검사 전부(아래 "품질 검사")                     |
| `bun run coverage`                         | 커버리지 표와 기준 확인                                   |
| `bun run load:realtime`                    | 실시간 서버 부하 측정(로컬 전용, autocannon)              |
| `bun run --filter @01/web products:render` | 상품 이미지 48장 다시 렌더                                |
| `bun run --filter @01/web screenshots`     | README 스크린샷(`docs/images/`) 다시 찍기                 |

### 품질 검사

`bun run check`가 CI와 같은 검사를 한 번에 돌립니다. CI(`.github/workflows/ci.yml`)도 같은 스크립트를 단계별로 부릅니다(`bun run check static|build|e2e|vitals|lighthouse-collect|lighthouse-assert`). PR에서는 바뀐 워크스페이스(와 그것을 쓰는 워크스페이스)만 검사하고, 웹이 안 바뀌면 빌드 뒤 단계를 건너뜁니다.

- 커버리지: Bun test `--coverage`. 로직 계층(패키지·실시간 서버 전체, 웹은 `ui/`·`.tsx`를 뺀 모델·API·설정·DB·인증)은 80% 이상, 전체는 지금 값 아래로 못 내려갑니다(`scripts/coverage-thresholds.json`). CI 요약에 표가 나옵니다.
- 시각 회귀: Playwright `toHaveScreenshot`으로 주요 화면 11개를 데스크톱·모바일에서 비교합니다(동작 줄이기, 애니메이션 멈춤, 3D 캔버스·현재 시각 가림). 기준 이미지(`apps/web/e2e/__screenshots__`)는 Linux CI에서 만들었고 Linux에서만 비교합니다.
- 성능: size-limit(클라이언트 JS·글꼴 크기), Lighthouse CI(데스크톱, 결과는 파일로만 저장), 3D 화면 Web Vitals(LCP·CLS)·초당 프레임(`e2e/perf.spec.ts`). 기준은 측정값에 맞췄습니다.
- 접근성: axe로 모든 화면·주요 상태(오류·결과·로그인 뒤·밝은 화면·모바일)를 검사합니다.
- CI가 실패할 때만 Playwright 리포트·차이 이미지·Lighthouse 결과를 7일 보관으로 올립니다.

환경 변수 이름과 뜻은 `.env.example`에 있습니다. 자세한 구조와 규칙은 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md), 레퍼런스와 상품 조사는 [docs/references.md](docs/references.md)에 있습니다.

### 오프라인 동작

네트워크가 없어도 모든 화면이 비거나 깨지지 않게 했습니다.

- `.env` 없이 `bun install` → `bun run dev`(또는 `bun run build` → `bun run preview`)만으로 시드 데이터와 함께 모든 화면이 뜹니다. `NEXT_PUBLIC_DEMO`를 비워 두면 데모 모드가 켜져 "손님으로 둘러보기"·"관리자로 둘러보기"와 관리 대시보드 시드까지 그대로 보입니다(`NEXT_PUBLIC_DEMO=0`일 때만 꺼짐). 데모는 서버 없이 브라우저 데모 DB(localStorage + 시드)로, 서버 모드는 프로세스 안의 PGlite로 돌아 외부 DB가 필요 없습니다.
- 글꼴(Chakra Petch·구름 산스·Albert Sans·Wanted Sans·Oxanium), 상품 이미지, 행성·지형 셰이더가 모두 저장소 안에 있습니다. 외부 CDN·웹 폰트·지도 타일을 쓰지 않습니다.
- 실시간 상담 서버(Socket.IO·MQTT)가 없거나 3초 안에 닿지 않으면 `role="status"`로 "○○ 서버에 연결할 수 없습니다" 안내를 띄우고, 빈 대화창 대신 데모 대화(질문 → 추천 답)를 보여 준 뒤 브라우저 안 상담 봇이 이어서 답합니다.
- 선글라스 가상 착용의 얼굴 인식 모델(BlazeFace)과 TensorFlow.js가 저장소 안에 있어 오프라인에서도 됩니다. 카메라 영상은 브라우저 안에서만 처리하고 보내지 않습니다.
- 결제는 네트워크를 쓰지 않는 시험 결제라 오프라인에서도 같습니다. WebGL이 없으면 3D 대신 정적인 화면과 목록을 보여 줍니다.
- Playwright `offline` 프로젝트가 localhost 밖 요청을 모두 끊은 채 모든 라우트(COURT ZERO 인트로·메인, 쇼핑몰 지도, 카테고리 6개·상품 상세, 이벤트 지도·행성 6개, 장바구니, 상담·데모 대화, 추천·결과, 로그인·가입, 404, 영어 화면)와 데모 입장 두 가지(손님: 장바구니 → 시험 결제 → 주문 상세·목록, 관리자: 대시보드·주문·상품)를 열어 내용, 오류 화면·끝나지 않는 로딩(`aria-busy`), 깨진 그림, 외부 요청, 페이지 오류, axe를 검사합니다.
- 배포본도 같은 검사를 돌릴 수 있습니다: `E2E_BASE_URL=https://01-shop-ryushin01.pages.dev bunx playwright test --project=offline`(그 주소 밖 요청을 끊음).

## 프로젝트 구조

```
apps/
├─ web/        쇼핑몰·이벤트·상담·추천·관리 (Next.js, FSD: _app · _pages · widgets · features · entities · shared)
└─ realtime/   실시간 상담 서버 (Socket.IO + Aedes MQTT 브로커)
packages/
├─ catalog/    상품·추천 규칙
└─ consult/    메시지 스키마·상담 봇 (웹과 실시간 서버가 함께 씀)
scripts/       검사·커버리지 스크립트
docs/          문서와 스크린샷
```

## 문서

| 문서                                                                    | 내용                                                  |
| ----------------------------------------------------------------------- | ----------------------------------------------------- |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)                              | 개발 안내(구조·데이터·인증·검사 도구)                 |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)                            | 구성과 설계 원칙                                      |
| [docs/sequence-diagrams.md](docs/sequence-diagrams.md)                  | 인트로·주문·상담·가상 착용·화면 전환·배포의 흐름 그림 |
| [docs/API.md](docs/API.md)                                              | Server Action·Route Handler                           |
| [docs/INTEGRATION.md](docs/INTEGRATION.md)                              | 인증·실시간 상담 연동                                 |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)                          | 토큰·공용 UI·접근성 기준                              |
| [docs/3D_MODELS.md](docs/3D_MODELS.md)                                  | 행성 3D 모델 교체(glTF를 `public/3d`에 넣기)          |
| [DEPLOYMENT.md](DEPLOYMENT.md) · [docs/RUNBOOK.md](docs/RUNBOOK.md)     | 배포·운영                                             |
| [docs/adr/](docs/adr/001-bun-workspaces-next-fsd.md)                    | 기술 결정 기록                                        |
| [ROADMAP.md](ROADMAP.md) · [SECURITY.md](SECURITY.md)                   | 로드맵·보안 정책                                      |
| [CHANGELOG.md](CHANGELOG.md) · [docs/references.md](docs/references.md) | 버전 기록 · 디자인 레퍼런스와 상품 조사               |
| [AGENTS.md](AGENTS.md)                                                  | 에이전트·기여자를 위한 작업 규칙                      |

## 출처

| 자료                     | 저작자                     | 라이선스                     | 쓰는 곳                                                                                                                                                                                                         |
| ------------------------ | -------------------------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01 로고(빨간 원형 "1")   | 아는 디자이너(이름 비공개) | 선물로 받아 사용 허락을 받음 | 원본 `apps/web/scripts/brand/logo-original.jpg` → 흰 바탕·그림자를 걷어 낸 벡터 `public/brand/logo.svg`, `favicon.ico`, `icon.png`, `apple-icon.png`, OG·트위터 이미지(`bun run --filter @01/web brand`로 생성) |
| Chakra Petch             | Cadson Demak               | SIL Open Font License 1.1    | 쇼핑몰·인트로·메인 영문·숫자 글꼴(라틴 400–700, `apps/web/src/shared/ui/font-files`)                                                                                                                            |
| 메인 장식 그래픽 5장     | LokAI(lokai.tech)          | 사용 허락을 받음             | `apps/web/public/images/elements/element-{4,5,6,7,9}.svg`, 메인 히어로·가로 스크롤 장식                                                                                                                         |
| Oxanium                  | Severin Meyer              | SIL Open Font License 1.1    | 이벤트 행성 지도 HUD 글꼴                                                                                                                                                                                       |
| 구름 산스                | 구름(goorm)                | SIL Open Font License 1.1    | 쇼핑몰·인트로·메인 한글 글꼴(눈누 웹폰트 파일)                                                                                                                                                                  |
| Albert Sans              | Andreas Hirsch 외          | SIL Open Font License 1.1    | 관리(`/admin`) 영문·숫자 글꼴(가변, 라틴)                                                                                                                                                                       |
| Wanted Sans              | Wanted Lab                 | SIL Open Font License 1.1    | 관리(`/admin`) 한글 글꼴(쓰는 글자만 남긴 가변 부분 집합, `apps/web/scripts/fonts/build-wanted.py`, 눈누 1269)                                                                                                  |
| BlazeFace 얼굴 인식 모델 | Google(TensorFlow.js 모델) | Apache License 2.0           | 선글라스 가상 착용, `apps/web/public/models/blazeface/`(model.json·가중치 약 400KB)                                                                                                                             |
| 상품 이미지 48장         | 이 저장소(직접 모델링)     | 직접 제작                    | `public/products/*.webp`(three.js 렌더 스튜디오로 생성)                                                                                                                                                         |

행성·지형·별은 모두 셰이더와 잡음 함수로 그려 외부 텍스처가 없습니다. 행성 자리는 `apps/web/public/3d/`에 glTF 모델을 넣어 바꿀 수 있고([docs/3D_MODELS.md](docs/3D_MODELS.md)), 넣은 모델의 출처는 위 표에 한 줄씩 더합니다(지금은 넣은 모델 없음).

### 디자인 레퍼런스

화면 구성·연출·인터랙션·색감은 아래 사이트를 사용 허락을 받고 참고해 직접 구현했습니다. LokAI 메인의 장식 그래픽(SVG 5장)만 그대로 받아 저장소에 넣었고, 그 밖의 코드·이미지·영상·글꼴 파일은 가져오지 않았습니다(글꼴은 위 표의 OFL 글꼴).

- 인트로: [Jordan Brand Court Zero](https://www.cssdesignawards.com/sites/jordan-brand-court-zero/29021/) 시작 화면(COURT ZERO)
- 메인: [LokAI](https://lokai.tech/en)
- 이벤트: [Astral Frontier](https://theastralfrontier.com/) ([CSS Design Awards](https://www.cssdesignawards.com/sites/astral-frontier/47074/))
- 쇼핑몰 메인: [Window to Mars](https://www.windowtomars.com/)
