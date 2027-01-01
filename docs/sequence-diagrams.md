# 시퀀스 다이어그램

주요 흐름을 "누가 누구에게 무엇을 하는지" 순서로 그렸습니다. 구조와 설계 이유는 [ARCHITECTURE.md](ARCHITECTURE.md), 서버 인터페이스는 [API.md](API.md)에 있습니다. 코드를 바꿔 흐름이 달라지면 이 문서도 함께 고칩니다.

## 1. 첫 방문: 인트로 → 스토어 또는 메인

같은 탭의 재방문·동작 줄이기에서는 인트로 없이 바로 메인 연출이 시작됩니다. 인트로와 메인 연출은 서로를 모르고, 창(window) 이벤트 `zero1:intro-done` 하나로만 이어집니다.

```mermaid
sequenceDiagram
    actor 손님
    participant HTML as 서버가 그린 HTML
    participant Boot as 판별 스크립트(INTRO_BOOT_SCRIPT)
    participant Intro as DescentIntro
    participant Scene as 3D 장면(lib/descent)
    participant Motion as HomeMotion
    손님->>HTML: / 열기
    HTML->>Boot: 첫 그림 전에 실행
    Boot->>HTML: html[data-intro] = play(첫 방문) · short(다른 날 다시 옴) · done(같은 탭·동작 줄이기)
    HTML-->>손님: 본문은 이미 그려져 있음(play·short면 CSS가 가림)
    opt React가 붙기 전에 Escape
        손님->>Boot: Escape
        Boot->>HTML: data-intro = done, sessionStorage에 "봤음"(CSS가 인트로를 숨김)
    end
    Intro->>Intro: 마운트: data-intro 확인
    alt play
        Intro->>HTML: 스크롤 잠금, 본문 inert, 대화상자에 초점
        alt 3D를 그릴 수 있는 기기
            Intro->>Scene: 조각을 받아 장면 만들기(받은 만큼 원이 참)
        else 소프트웨어 WebGL·데이터 절약·실패
            Intro->>Intro: 그림 6장으로 대신
        end
        손님->>Intro: 아래로 굴리기
        Intro->>Scene: draw(진행값)
        alt 끝까지 내려감
            Intro->>손님: /shop으로 이동
        else 건너뛰기 · Escape
            Intro->>HTML: 잠금 해제, "봤음" 기록, data-intro = done
        end
    else short
        Intro->>HTML: 원만 짧게 채운 뒤 data-intro = done
    else done
        Intro->>HTML: 아무것도 그리지 않음
    end
    Intro-)Motion: window 이벤트 zero1:intro-done
    Motion->>HTML: 히어로 등장 연출 시작(Web Animations)
```

## 2. 주문: 장바구니 → 시험 결제 → 주문 상세

화면 코드(`checkout-form.tsx`)의 `import { placeOrder } from "../api/place-order"`는 두 모드에서 같습니다. 데모 빌드는 같은 이름의 `place-order.demo.ts`를 고릅니다.

### 서버 모드(`NEXT_PUBLIC_DEMO=0`)

```mermaid
sequenceDiagram
    actor 손님
    participant Form as CheckoutForm(브라우저)
    participant Action as placeOrder(Server Action)
    participant Auth as Better Auth
    participant Pay as mockGateway
    participant DB as PGlite(Drizzle)
    손님->>Form: 주문서 작성, 결제하기
    Form->>Form: zod 검사(checkoutFormSchema)
    Form->>Action: { form, lines } (금액은 보내지 않음)
    Action->>Auth: currentUser()
    alt 로그인 안 됨
        Action-->>Form: { ok: false, error: "auth" }
        Form->>손님: /login?next=/checkout 으로 이동
    end
    Action->>Action: 입력 재검사 + 상품 목록으로 금액 재계산(orderAmounts: 장바구니 + 쿠폰)
    Action->>DB: product_overrides(고친 이름·정가)와 product_stock(고친 재고) 읽기
    alt 재고보다 많이 담음(shortOfStock)
        Action-->>Form: { ok: false, error: "stock" }
        Form->>손님: role="alert"로 재고 부족 안내
    end
    Action->>Pay: charge(금액, 수단, 카드 번호)
    alt 거절(4000 0000 0000 0002)
        Action->>DB: payments에 거절 기록
        Action-->>Form: { ok: false, error: "declined" }
        Form->>손님: role="alert"로 거절 안내
    else 승인
        Action->>DB: 한 트랜잭션: 재고 재확인 → orders → order_items → payments → product_stock 수량만큼 줄이기(changeStock)
        Action-->>Form: { ok: true, orderId }
        Form->>Form: 장바구니 비우기
        Form->>손님: /orders/<번호>?paid=1 로 이동
    end
```

### 공개 데모(정적 사이트)

```mermaid
sequenceDiagram
    actor 손님
    participant Form as CheckoutForm
    participant Demo as placeOrder(place-order.demo.ts)
    participant Store as 브라우저 데모 DB(Valtio + localStorage)
    participant Pages as Cloudflare Pages
    손님->>Form: 주문서 작성, 결제하기
    Form->>Demo: { form, lines }
    Demo->>Store: demoSessionUser()
    Demo->>Demo: 입력 재검사 + 금액 재계산 + 재고 확인(데모 DB의 stock) + 시험 결제(서버 모드와 같은 순서)
    Demo->>Store: addOrder(주문·품목·결제, 재고를 수량만큼 줄임) → 즉시 localStorage에 저장
    Demo-->>Form: { ok: true, orderId }
    Form->>Pages: /orders/ord-…?paid=1 요청
    Pages-->>Form: _redirects 규칙으로 /orders/_ 화면(200)
    Form->>Store: 주소에서 주문 번호를 읽어 주문 조회
    Form-->>손님: 주문 상세 + 결제 완료 안내
```

### 주문 뒤: 취소·교환 반품 신청

손님은 주문 상세에서 보내기 전(결제 완료·상품 준비 중)이면 취소하고, 배송 완료 뒤에는 교환·반품을 신청합니다. 화면과 주문을 바꾸는 쪽이 같은 규칙(`_pages/order-detail/model/change.ts`의 `allowedChange`)을 씁니다. 공개 데모는 같은 이름의 `request-change.demo.ts`가 데모 DB를 고칩니다.

```mermaid
sequenceDiagram
    actor 손님
    participant View as OrderActions(주문 상세)
    participant Action as requestOrderChange(Server Action)
    participant DB as PGlite(Drizzle)
    손님->>View: 주문 취소(또는 교환·반품 신청)
    View-->>손님: 한 번 더 묻기(취소하기 / 그대로 두기)
    손님->>View: 취소하기
    View->>Action: (주문 번호, "cancel" | "return")
    Action->>Action: 로그인 → 입력 확인 → 내 주문인지 → allowedChange(지금 상태)
    alt 할 수 없는 변경(그 사이 상태가 바뀜 등)
        Action-->>View: { ok: false }
        View-->>손님: role="alert" 안내
    else 할 수 있음
        Action->>DB: status = cancelled | returning (지금 상태일 때만), 취소면 같은 트랜잭션에서 재고 되돌리기
        Action-->>View: { ok: true }
        View->>View: router.refresh()(서버 모드만)
        View-->>손님: role="status" 안내, 새 상태 표시
    end
```

### 주문 뒤: 같은 상품 다시 담기

주문 상세의 "같은 상품 다시 담기"는 서버를 거치지 않습니다. `planReorder`(`_pages/order-detail/model/reorder.ts`)가 주문 품목 가운데 지금도 상품 목록에 있고 재고가 있는 것만 고르고(수량은 재고와 한 상품 최대 9개 안으로), `ReorderButton`이 `cartActions.add`로 브라우저 장바구니에 담은 뒤 담은 수·뺀 수를 `role="status"`로 알립니다. 공개 데모는 관리 화면에서 고친 재고(브라우저 데모 DB)를 봅니다. 재고는 결제 때 `placeOrder`가 다시 확인합니다.

## 3. 상담: 연결과 대체 경로

고른 방식이 3초 안에 연결되지 않으면 브라우저 안 상담 봇으로 바뀝니다. 공개 데모는 서버 주소가 없어 처음부터 브라우저 안 봇입니다. 서버와 브라우저 안 봇은 같은 함수(`@01/consult`의 `replyTo`)로 답합니다.

```mermaid
sequenceDiagram
    actor 손님
    participant Panel as ConsultPanel
    participant Hook as useConsult
    participant T as 전송 방식(Socket.IO · MQTT)
    participant RT as apps/realtime
    participant Bot as 브라우저 안 봇(createLocalTransport)
    Panel->>Hook: 고른 방식, 서버 주소
    alt 서버 주소 있음
        Hook->>T: connect() (라이브러리는 이때 import)
        T->>RT: 연결 시도(최대 3초)
        alt 연결됨
            RT-->>T: 연결 완료
            Hook-->>Panel: 상태 connected
            손님->>Panel: 메시지 보내기
            Panel->>T: send
            T->>RT: consult:send 또는 01/consult/<세션>/in
            RT->>RT: zod 검사 → replyTo
            RT-->>T: 내 메시지, 입력 중, 봇의 답
            T-->>Panel: 대화에 추가
        else 실패·시간 초과
            Hook->>Bot: 브라우저 안 봇으로 교체
            Hook-->>Panel: 상태 fallback, role="status"로 "연결할 수 없습니다"
            Hook->>Panel: 데모 대화(질문 → 답) 먼저 보여 줌
        end
    else 서버 주소 없음(공개 데모)
        Hook->>Bot: 처음부터 브라우저 안 봇
        Hook->>Panel: 데모 대화 먼저 보여 줌
    end
    손님->>Panel: 메시지 보내기
    Panel->>Bot: send
    Bot-->>Panel: 내 메시지 → 입력 중 → 0.5초 뒤 답(단어 단위로 흘려 보여 줌)
```

## 4. 선글라스 가상 착용

카메라 권한과 TensorFlow.js·모델은 버튼을 누른 뒤에만 요청합니다. 영상은 브라우저 밖으로 나가지 않습니다.

```mermaid
sequenceDiagram
    actor 손님
    participant UI as TryOn
    participant Cam as 카메라(getUserMedia)
    participant Det as face-detector(동적 import)
    participant Model as /models/blazeface(저장소 안)
    participant Canvas as 캔버스
    손님->>UI: 카메라 켜고 써 보기
    UI->>Cam: 권한 요청
    alt 거부
        Cam-->>UI: NotAllowedError
        UI-->>손님: role="status"로 허용 방법 안내
    else 허용
        Cam-->>UI: 영상 스트림
        UI->>Det: import + loadFaceDetector()
        Det->>Model: model.json·가중치 받기(같은 출처)
        loop 프레임마다
            UI->>Det: findEyes(video)
            Det-->>UI: 두 눈 좌표 또는 null
            UI->>Canvas: 지우고 placeGlasses → drawGlasses
        end
        손님->>UI: 끄기(또는 화면을 떠남)
        UI->>Cam: track.stop()
    end
```

## 5. 상품 카드 → 상세의 그림 전환

카드와 상세의 그림이 같은 전환 이름(`product-image-<slug>`)을 가지므로 브라우저가 "같은 그림"으로 보고 자리·크기를 이어 줍니다. 지원하지 않는 브라우저와 동작 줄이기에서는 지금처럼 바로 바뀝니다.

```mermaid
sequenceDiagram
    actor 손님
    participant List as 목록(ProductCard)
    participant Next as Next.js 라우터
    participant React as React 19.3
    participant Browser as 브라우저(View Transitions API)
    participant Detail as 상세(ProductImage)
    손님->>List: 상품 카드 누르기
    List->>Next: /shop/products/<slug> 로 이동(전환으로 처리)
    Next->>React: 새 화면 렌더
    React->>Browser: startViewTransition, 카드 그림에 이름 붙임
    Browser->>Browser: 지금 화면을 찍어 둠
    React->>Detail: 상세 화면으로 교체, 큰 그림에 같은 이름
    Browser-->>손님: 카드 자리의 그림이 상세 자리로 커지며 이동
```

## 6. 빌드와 배포(공개 데모)

```mermaid
sequenceDiagram
    actor 개발자
    participant GH as GitHub(main)
    participant CI as CI(ci.yml)
    participant Deploy as Deploy(deploy.yml)
    participant Build as scripts/build.ts
    participant CF as Cloudflare Pages
    개발자->>GH: PR 생성
    GH->>CI: 바뀐 워크스페이스 판별 → static, build → E2E·Lighthouse
    CI->>CI: required가 static·build·E2E 결과를 모아 판정(Lighthouse 제외)
    CI-->>GH: 필수 검사 Lint · Format · Typecheck · Test 결과(실패면 병합이 막힘)
    CI-->>개발자: 검사 결과
    개발자->>GH: squash 병합
    GH->>Deploy: push(main)
    Deploy->>Build: bun run deploy
    Build->>Build: next build 두 번(한국어 /, 영어 /en) → out/ 합치기
    Build->>Build: out/_headers(보안 헤더), out/_redirects(주문 번호 주소) 쓰기
    Build->>CF: wrangler pages deploy out --branch main
    CF-->>개발자: https://01-shop-ryushin01.pages.dev/
    개발자->>CF: 200·보안 헤더 확인, 배포본 오프라인 E2E
```
