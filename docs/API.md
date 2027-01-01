# 서버 인터페이스

01은 별도 REST API 없이 Next.js Server Action과 Better Auth 핸들러만 서버에 노출합니다(서버 모드, `NEXT_PUBLIC_DEMO=0`). 공개 데모는 정적 사이트라 서버 인터페이스가 없고, 아래 Server Action마다 같은 이름·같은 결과 모양의 브라우저 구현(`*.demo.ts`, 브라우저 데모 DB)을 빌드가 대신 고릅니다. 모든 Server Action은 공개된 HTTP POST 엔드포인트처럼 외부에서 직접 호출될 수 있으므로 서버에서 세션과 입력을 다시 검증합니다.

## Route Handler

| 경로                 | 메서드    | 내용                                                                                                                                      |
| -------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `/api/auth/[...all]` | GET, POST | Better Auth 핸들러(`apps/web/src/app/api/auth/[...all]/route.server.ts`, 서버 모드에서만). 이메일·비밀번호 가입·로그인·로그아웃·세션 조회 |

`/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, 아이콘·OG 이미지는 정적 파일 규칙(`app/robots.ts` 등)이 만듭니다.

실시간 상담 서버(`apps/realtime`)는 웹과 따로 뜨는 프로세스이며, Socket.IO 이벤트·MQTT 토픽과 상태 확인 주소(`GET /health`)는 [INTEGRATION.md](INTEGRATION.md)에 있습니다.

## Server Action

| 이름                                  | 파일                                        | 인증                     | 입력 → 결과                                                                                                                                                                     | 부수 효과                                                                                                     |
| ------------------------------------- | ------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `placeOrder(input)`                   | `_pages/checkout/api/place-order.ts`        | 로그인 필요              | 배송 폼·장바구니·쿠폰 코드(선택)(`placeOrderSchema`) → `{ ok: true, orderId }` 또는 `{ ok: false, error: "auth" \| "invalid" \| "empty" \| "stock" \| "coupon" \| "declined" }` | 금액 재계산(쿠폰 포함, `model/coupon.ts`), 재고 확인, 시험 결제, 주문·품목·결제 저장(거절도 결제 기록에 남김) |
| `requestOrderChange(orderId, change)` | `_pages/order-detail/api/request-change.ts` | 로그인 필요, 자기 주문만 | `"cancel"`(결제 완료·상품 준비 중) 또는 `"return"`(배송 완료) → `{ ok: boolean }`(상태에 맞지 않으면 `false`)                                                                   | 주문 상태를 `cancelled`·`returning`으로, 그 사이 상태가 바뀌었으면 바꾸지 않음                                |
| `updateOrderStatus(input)`            | `_pages/admin/api/update-status.ts`         | `role === "admin"`만     | `{ orderId, status }`(zod) → `{ ok: boolean }`                                                                                                                                  | 주문 상태 갱신, `revalidatePath("/admin")`                                                                    |
| `updateStock(slug, stock)`            | `_pages/admin/api/update-stock.ts`          | `role === "admin"`만     | 상품 slug, 0~9999 정수 → `{ ok: boolean }`                                                                                                                                      | `product_stock` 표에 저장(있으면 바꿈). 상품 상세의 재고·담기 버튼과 `placeOrder`의 재고 확인에 반영          |
| `updateProduct(slug, name, price)`    | `_pages/admin/api/update-product.ts`        | `role === "admin"`만     | 상품 slug, 이름(1~60자), 정가(1~10,000,000 정수) → `{ ok: boolean }`                                                                                                            |
| `demoSignIn(role)`                    | `features/sign-in/api/demo-sign-in.ts`      | 없음, 데모 모드에서만    | `"customer" \| "admin"` → `{ ok: boolean }`                                                                                                                                     | 데모 계정으로 로그인(공개 데모는 `.demo.ts`). 서버 모드에서는 아무것도 하지 않고 `ok: false`                  |
| `setLocale(value)`                    | `features/preferences/api/set-locale.ts`    | 없음                     | `"ko" \| "en"`(잘못된 값은 기본값으로) → 없음                                                                                                                                   | 언어 쿠키(1년, `SameSite=Lax`) 설정. 공개 데모는 같은 화면의 다른 언어판(`/en`)으로 이동                      |

공개 데모의 브라우저 구현이 다른 점은 둘입니다. `placeOrder`는 거절된 결제를 기록으로 남기지 않고, `updateOrderStatus`·`requestOrderChange`는 `revalidatePath` 없이 브라우저 데모 DB를 바로 고칩니다(화면은 Valtio가 다시 그립니다). 호출 순서는 [sequence-diagrams.md](sequence-diagrams.md)의 "주문"에 있습니다.

## 시험 결제 규칙

`PaymentGateway`(`_pages/checkout/model/payment.ts`)의 `mockGateway`만 있습니다. 카드 `4000 0000 0000 0002`는 거절, 그 밖은 승인이며 계좌이체·간편결제는 늘 승인입니다. 실제 대행사를 붙이려면 같은 모양으로 구현하고 키는 서버 환경 변수에만 둡니다(`NEXT_PUBLIC_*` 금지).
