# 운영 매뉴얼

공개 데모(https://01-shop-ryushin01.pages.dev/, Cloudflare Pages 정적 사이트)를 운영하다 문제가 생겼을 때의 절차입니다. 상태는 짐작하지 말고 아래 명령 결과로 확인합니다.

## 심각도

| 등급  | 기준                                                              | 대응                   |
| ----- | ----------------------------------------------------------------- | ---------------------- |
| SEV-1 | 운영 주소가 200이 아니거나 모든 화면이 깨짐                       | 바로 롤백              |
| SEV-2 | 핵심 흐름(데모 입장·장바구니·시험 결제·관리 대시보드) 하나가 실패 | 롤백하거나 당일 fix PR |
| SEV-3 | 문구·스타일·특정 화면의 작은 문제                                 | 다음 PR에서 수정       |

## 먼저 확인할 것

```bash
curl -sI https://01-shop-ryushin01.pages.dev/ | head -1          # 200인지
E2E_BASE_URL=https://01-shop-ryushin01.pages.dev bunx playwright test --project=offline   # 모든 화면 축
gh run list --limit 5                                          # 최근 CI
```

`bunx wrangler pages deployment list --project-name 01-shop-ryushin01`로 마지막 운영 배포가 병합 커밋인지 봅니다.

## 롤백

1. Cloudflare 대시보드(Workers & Pages → `01-shop-ryushin01` → Deployments)에서 직전 운영 배포의 "Rollback to this deployment"로 되돌립니다. 또는 직전 릴리스 태그를 받아 `bun run deploy`.
2. 원인이 된 PR을 되돌리는 revert PR을 만들어 CI 통과 뒤 squash로 병합합니다. 직접 `main`에 푸시하지 않습니다.
3. 되돌린 배포가 운영인지, 주소가 200인지 다시 확인합니다.

## 자주 만나는 상황

| 증상                                      | 원인과 조치                                                                                                                                                               |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 병합했는데 배포가 안 올라옴               | 배포는 자동이 아님. `main`을 받아 이 Mac에서 `bun run deploy`(wrangler OAuth 로그인 필요)                                                                                 |
| 로그인이 풀림, 주문이 안 보임             | 데모 데이터는 브라우저(localStorage `01-demo-db`·`01-demo-session`)에만 있음. 다른 브라우저·사생활 보호 창·저장소 지움·"데모 데이터 초기화"면 시드로 돌아가는 것이 정상   |
| 주문 상세 주소가 404                      | `out/_redirects`의 `/orders/ord-* /orders/_ 200` 규칙이 빠짐. `scripts/build.ts`로 다시 빌드·배포                                                                         |
| "데모 입장" 버튼이 안 보임                | `NEXT_PUBLIC_DEMO=0`(서버 모드)으로 빌드됨. 비우거나 `1`로 되돌리고 다시 배포(빌드 때 박힘)                                                                               |
| 운영(데모 아님)에서 서버가 시작 직후 멈춤 | `BETTER_AUTH_SECRET`이 없음. 32자 이상 값을 넣음                                                                                                                          |
| 상담이 "연결할 수 없음"                   | `NEXT_PUBLIC_REALTIME_URL`·`NEXT_PUBLIC_MQTT_URL`이 닿지 않음. 3초 뒤 브라우저 안 봇이 이어 답하는 것이 정상. 실시간 서버를 쓴다면 `CORS_ORIGINS`에 웹 주소가 있는지 확인 |
| 상품 이미지만 깨짐                        | `apps/web/public/products/<slug>.webp` 누락. `bun run --filter @01/web products:render <slug>`                                                                            |
| DB 스키마를 바꾼 뒤 시작 오류             | `bun run --filter @01/web db:generate`로 `drizzle/`과 `migrations.gen.ts`를 함께 다시 만들었는지 확인                                                                     |
| 시각 회귀만 실패                          | 기준 이미지(`apps/web/e2e/__screenshots__`)는 Linux CI 결과물로만 바꿈                                                                                                    |

## 사후 기록

SEV-1·2는 원인, 영향 시간, 조치, 재발 방지(테스트·검사 추가)를 PR 본문과 `CHANGELOG.md`의 수정 항목에 남깁니다. 버그를 고칠 때는 고치기 전에 실패하는 테스트를 함께 넣습니다.
