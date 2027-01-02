# 01 (제로원) - 궤도 위의 패션 편집숍

[![CI](https://github.com/ryushin01/01/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ryushin01/01/actions/workflows/ci.yml)
![version](https://img.shields.io/badge/version-1.22.0-e0692a)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![Bun](https://img.shields.io/badge/Bun-1.4-f9f1e1?logo=bun&logoColor=black)

선글라스·슈트·넥타이·팔찌·반지·목걸이를 파는 가상의 패션 쇼핑몰입니다. 달에 선 우주인에서 시작해 광화문 매장까지 내려오는 첫 방문 3D 인트로와 스크롤로 펼쳐지는 메인, 상품 사진 384장이 깔린 사진 벽, 굴리면 불꽃 아이콘 안으로 파고들며 장면이 이어지는 이벤트, 실시간 상담(Socket.IO·MQTT), 시험 결제, 스타일 추천, 관리 대시보드까지 한 저장소(Bun workspaces)에 담았습니다.

**[데모 바로 보기](https://01-shop-ryushin01.pages.dev/)** · 로그인 화면의 **손님으로 둘러보기**·**관리자로 둘러보기**로 가입 없이 들어갑니다. 공개 데모는 서버 없는 정적 사이트(Cloudflare Pages)이고, 계정·주문은 이 브라우저(localStorage)에만 남습니다. 영어판은 `/en`입니다.

> **프로젝트 상태:** 실제 서비스 런칭을 가정해 다듬은 **포트폴리오 프로젝트**입니다(지금 버전은 위 배지와 [CHANGELOG.md](CHANGELOG.md)). 상품·주문·계정은 모두 가상이며, 결제는 실제 키 없이 시험 모드로만 동작합니다. 실존 브랜드의 상표·제품명·제품 사진은 쓰지 않았고, 상품 이미지는 직접 모델링한 3D 렌더입니다.

## 목차

- [핵심 화면](#핵심-화면)
- [주요 기능](#주요-기능)
- [기술 스택](#기술-스택)
- [시작하기](#시작하기)
- [프로젝트 구조](#프로젝트-구조)
- [문서](#문서)
- [웹 폰트](#웹-폰트)
- [출처](#출처)

## 핵심 화면

| 인트로(첫 방문)                                                                                                                                            | 메인                                                                                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| ![달 표면에 선 흰 우주복의 우주인이 지구를 바라보는 첫 장면, 아래에 궤도 위의 패션 편집숍 문구와 아래로 굴리기, 오른쪽 위 건너뛰기](docs/images/intro.png) | ![큰 01 제목과 픽셀 번개 장식, 왼쪽 아래 끌어 볼 수 있는 01 상담 창, 오른쪽 아래 슬로건과 쇼핑몰 둘러보기 버튼](docs/images/home.png) |

| 스토어 사진 벽                                                                                                                                        | 색으로 늘어놓기                                                                                                           |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| ![색색의 배경지 위 반지·목걸이·선글라스 사진이 화면 가득 깔리고, 아래 크림색 반원 다이얼이 가격을 가리키는 스토어 첫 화면](docs/images/shop-hero.png) | ![상품 사진 수백 장을 색 차례로 늘어놓은 사진 벽. 은색에서 금색, 갈색, 초록, 파랑으로 이어진다](docs/images/shop-map.png) |

| 이벤트 첫 화면                                                                                                                      | 이벤트 할인 장면                                                                                                      |
| ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| ![분홍 수채 물감 배경 가운데 불꽃이 타오르는 불꽃 모양 아이콘과 위아래로 휜 A NIGHT OF FIREWORKS 글자](docs/images/event-intro.png) | ![할인하는 상품 여섯이 모여 있고 가운데 두 줄 글과 전체 상품 보기 단추가 있는 이벤트 장면](docs/images/event-map.png) |

| 카테고리 할인 목록                                                                                      | 상품 상세                                                                                                                       |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| ![위에 넥타이 최대 40% 할인 배너, 가운데 할인 상품 카드, 아래 페이지 이동](docs/images/event-deals.png) | ![아이보리 캣아이 선글라스 사진 아래의 돌려 보기 다이얼과 가격, 소재, 장바구니 담기, 카메라로 써 보기](docs/images/product.png) |

| 결제                                                                             | 실시간 상담                                                                               |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| ![배송 정보와 결제 수단, 시험 카드 안내가 있는 주문서](docs/images/checkout.png) | ![상담 봇이 결혼식 하객 넥타이를 추천하고 상품 링크를 보여 준다](docs/images/consult.png) |

| 스타일 추천                                                                                                           | 관리 대시보드                                                                                                                      |
| --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| ![예산과 카테고리를 고르는 설문 아래에 추천 결과 8개(목걸이·넥타이·반지 카드와 추천 이유)](docs/images/recommend.png) | ![어두운 우주에 붉은 행성과 위성 셋, 왼쪽에 30일 매출·주문·평균 주문 금액·구매 고객 판, 아래에 매출 그래프](docs/images/admin.png) |

스크린샷은 `bun run --filter @01/web screenshots`로 다시 찍습니다([docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)).

### 데모 둘러보기

| 화면 축   | 주소                             | 들어가는 방법                                                                                                                      |
| --------- | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 메인      | `/`                              | 첫 방문은 달에서 광화문 매장까지 내려오는 인트로(끝까지 굴리면 쇼핑몰, 건너뛰면 메인). 메뉴·카드·바닥 메뉴로 모든 화면 축에 들어감 |
| 쇼핑몰    | `/shop`                          | **눌러서 시작** → 굴려서 크기, 끌어서 이동, 사진을 눌러 크게 보기(키보드는 화살표·Enter)                                           |
| 검색·찜   | `/shop/search`, `/shop/wishlist` | 머리글의 돋보기·하트 아이콘                                                                                                        |
| 이벤트    | `/event`                         | 굴려서 장면 넘기기(왼쪽 점으로 바로 가기) → **할인 보기** → 카드 → `/event/<카테고리>`                                             |
| 상담      | `/consult`                       | 메시지를 보내거나 자주 묻는 질문 누르기                                                                                            |
| 추천      | `/recommend`                     | 자리·스타일·예산 고르기                                                                                                            |
| 결제·주문 | `/checkout`, `/orders`           | `/login`에서 **손님으로 둘러보기**                                                                                                 |
| 관리      | `/admin`                         | `/login`에서 **관리자로 둘러보기**                                                                                                 |

- 시험 결제: 승인 `4242 4242 4242 4242`, 거절 `4000 0000 0000 0002`, 유효기간은 미래 날짜, CVC는 아무 세 자리. 계좌이체·간편결제는 늘 승인됩니다.
- 데모 데이터: 처음 열면 이 브라우저에 시드(데모 계정 2개, 가상 손님 10명, 지난 30일 주문 72건)를 저장합니다. 새로 고쳐도 남고, 화면 위 안내 띠의 **데모 데이터 초기화**를 누르면 처음 상태로 돌아갑니다.

## 주요 기능

- 상품 48개(카테고리 6개 × 8개) 목록·정렬·가격대 다이얼·스타일 거르기·검색·상세(다이얼로 한 바퀴 돌려 보기·그림 크게 보기), 찜·최근 본 상품(브라우저 저장), 장바구니(브라우저 저장), 주문서 검증, 쿠폰(데모 코드 WELCOME10·ZERO01), 시험 결제(승인·거절), 주문 내역·상세, 주문 취소(보내기 전)·교환 반품 신청(배송 완료 뒤)·같은 상품 다시 담기
- 데모 계정 로그인과 이메일 가입·로그인, 관리자만 보이는 대시보드(3D 행성, 직접 그린 SVG 차트, 7·30·90일)·주문 상태 변경·주문 CSV 내려받기·상품 판매량·재고 편집·상품 이름과 정가 편집(행성 지도에서 카테고리 고르기)·인트로에서 내려갈 지역 고르기. 공개 데모는 브라우저 데모 DB로, 서버 모드(`NEXT_PUBLIC_DEMO=0`)는 Better Auth + PGlite로 같은 화면이 동작합니다.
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
| 3D              | three.js(인트로 장면, 상품 렌더 스튜디오)                                                                                                                                      |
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

`bun run check`가 CI와 같은 검사를 한 번에 돌립니다. CI(`.github/workflows/ci.yml`)도 같은 스크립트를 단계별로 부릅니다(`bun run check static|build|e2e|vitals|lighthouse-collect|lighthouse-assert`). PR에서는 바뀐 워크스페이스(와 그것을 쓰는 워크스페이스)만 검사하고, 웹이 안 바뀌면 빌드 뒤 단계를 건너뜁니다. DB 스키마와 마이그레이션 산출물이 어긋나면 `static`이, 데모 짝(`*.demo.ts`)이 빠지면 `build`가 실패합니다.

커버리지·시각 회귀·성능·접근성 기준과 CI 결과물 보관은 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)의 "품질 검사 기준"에 있습니다.

환경 변수 이름과 뜻은 `.env.example`에 있습니다. 자세한 구조와 규칙은 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md), 레퍼런스와 상품 조사는 [docs/references.md](docs/references.md)에 있습니다.

### 오프라인 동작

네트워크가 없어도 모든 화면이 비거나 깨지지 않습니다.

- `.env` 없이 `bun install` → `bun run dev:web`(또는 `bun run build` → `bun run preview`)만으로 시드와 함께 모든 화면이 뜹니다.
- 글꼴·상품 이미지·셰이더·얼굴 인식 모델이 모두 저장소 안에 있고, 외부 CDN·웹 폰트·지도 타일을 쓰지 않습니다.
- 상담 서버가 없거나 3초 안에 닿지 않으면 안내를 띄우고 브라우저 안 상담 봇이 답합니다. WebGL이 없으면 3D 대신 정적인 화면과 목록을 보여 줍니다.
- 검사: `bunx playwright test --project=offline`(배포본은 앞에 `E2E_BASE_URL=https://01-shop-ryushin01.pages.dev`).

자세한 대체 방식과 검사 범위는 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)의 "오프라인·데모 설계"에 있습니다.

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
| [docs/3D_MODELS.md](docs/3D_MODELS.md)                                  | 행성 3D 모델 교체(glTF를 `public/3d`에 넣기)          |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)                            | 구성과 설계 원칙                                      |
| [docs/sequence-diagrams.md](docs/sequence-diagrams.md)                  | 인트로·주문·상담·가상 착용·화면 전환·배포의 흐름 그림 |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)                          | 토큰·공용 UI·접근성 기준                              |
| [docs/API.md](docs/API.md)                                              | Server Action·Route Handler                           |
| [docs/INTEGRATION.md](docs/INTEGRATION.md)                              | 인증·실시간 상담 연동                                 |
| [DEPLOYMENT.md](DEPLOYMENT.md) · [docs/RUNBOOK.md](docs/RUNBOOK.md)     | 배포·운영                                             |
| [docs/adr/](docs/adr/001-bun-workspaces-next-fsd.md)                    | 기술 결정 기록                                        |
| [ROADMAP.md](ROADMAP.md) · [SECURITY.md](SECURITY.md)                   | 로드맵·보안 정책                                      |
| [CHANGELOG.md](CHANGELOG.md) · [docs/references.md](docs/references.md) | 버전 기록 · 디자인 레퍼런스와 상품 조사               |
| [AGENTS.md](AGENTS.md)                                                  | 에이전트·기여자를 위한 작업 규칙                      |

## 웹 폰트

| 글꼴         | 저작자            | 라이선스                  | 쓰는 곳                                                                                                        |
| ------------ | ----------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Chakra Petch | Cadson Demak      | SIL Open Font License 1.1 | 쇼핑몰·인트로·메인 영문·숫자 글꼴(라틴 400–700, `apps/web/src/shared/ui/font-files`)                           |
| Cinzel       | Natanael Gama     | SIL Open Font License 1.1 | 이벤트 영문 제목                                                                                               |
| Gowun Batang | Yanghee Ryu       | SIL Open Font License 1.1 | 이벤트 본문(쓰는 글자만 담음)                                                                                  |
| 구름 산스    | 구름(goorm)       | SIL Open Font License 1.1 | 쇼핑몰·인트로·메인 한글 글꼴(눈누 웹폰트 파일)                                                                 |
| Albert Sans  | Andreas Hirsch 외 | SIL Open Font License 1.1 | 관리(`/admin`) 영문·숫자 글꼴(가변, 라틴)                                                                      |
| Wanted Sans  | Wanted Lab        | SIL Open Font License 1.1 | 관리(`/admin`) 한글 글꼴(쓰는 글자만 남긴 가변 부분 집합, `apps/web/scripts/fonts/build-wanted.py`, 눈누 1269) |

## 출처

| 자료                     | 저작자                     | 라이선스                     | 쓰는 곳                                                                                                                                                                                                         |
| ------------------------ | -------------------------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01 로고(빨간 원형 "1")   | 아는 디자이너(이름 비공개) | 선물로 받아 사용 허락을 받음 | 원본 `apps/web/scripts/brand/logo-original.jpg` → 흰 바탕·그림자를 걷어 낸 벡터 `public/brand/logo.svg`, `favicon.ico`, `icon.png`, `apple-icon.png`, OG·트위터 이미지(`bun run --filter @01/web brand`로 생성) |
| 메인 장식 그래픽 5장     | LokAI(lokai.tech)          | 사용 허락을 받음             | `apps/web/public/images/elements/element-{4,5,6,7,9}.svg`, 메인 히어로·가로 스크롤 장식                                                                                                                         |
| BlazeFace 얼굴 인식 모델 | Google(TensorFlow.js 모델) | Apache License 2.0           | 선글라스 가상 착용, `apps/web/public/models/blazeface/`(model.json·가중치 약 400KB)                                                                                                                             |
| 상품 이미지 48장         | 이 저장소(직접 모델링)     | 직접 제작                    | `public/products/*.webp`(three.js 렌더 스튜디오로 생성)                                                                                                                                                         |

인트로 자료(`apps/web/public/intro/`):

| 자료                                   | 출처                                              | 라이선스                                |
| -------------------------------------- | ------------------------------------------------- | --------------------------------------- |
| 매장 건물(`store.glb`, `store-*.webp`) | Amelinco Office Building by adonis-dio(Sketchfab) | CC BY 4.0, 옥상 설비를 빼고 그림을 줄임 |
| 옥상 망원경(`telescope.glb`)           | DP HW telescope by aleksankas(Sketchfab)          | CC BY 4.0, 면을 줄임                    |
| 광화문 건물·길·물(`gwanghwamun.bin`)   | © OpenStreetMap 기여자                            | ODbL 1.0                                |
| 달 지형·우주복·지구와 구름 그림        | NASA                                              | 공개 자료(표장은 뺌)                    |

이벤트의 물감·불꽃·불티는 모두 셰이더와 잡음 함수로 그려 외부 그림이 없고, 장면의 상품 그림은 상품 렌더 스튜디오로 만들었습니다.

### 디자인 레퍼런스

화면 구성·연출·인터랙션·색감은 아래 사이트를 사용 허락을 받고 참고해 직접 구현했습니다. LokAI 메인의 장식 그래픽(SVG 5장)과 YSM Group의 불꽃 아이콘 윤곽만 그대로 받아 저장소에 넣었고, 그 밖의 코드·이미지·영상·글꼴 파일은 가져오지 않았습니다(글꼴은 위 [웹 폰트](#웹-폰트)의 OFL 글꼴).

- 메인: [LokAI](https://lokai.tech/en)
- 이벤트: [YSM Group](https://ysmgroup-inc.com/)(꽃잎 대신 불꽃)
- 쇼핑몰: [Elsewhere](https://www.gampert.io/elsewhere)
