# 운영 매뉴얼

공개 데모(https://01-ryushin01.vercel.app/)를 운영하다 문제가 생겼을 때의 절차입니다. 상태는 짐작하지 말고 아래 명령 결과로 확인합니다.

## 심각도

| 등급  | 기준                                                              | 대응                   |
| ----- | ----------------------------------------------------------------- | ---------------------- |
| SEV-1 | 운영 주소가 200이 아니거나 모든 화면이 깨짐                       | 바로 롤백              |
| SEV-2 | 핵심 흐름(데모 입장·장바구니·시험 결제·관리 대시보드) 하나가 실패 | 롤백하거나 당일 fix PR |
| SEV-3 | 문구·스타일·특정 화면의 작은 문제                                 | 다음 PR에서 수정       |

## 먼저 확인할 것

```bash
curl -sI https://01-ryushin01.vercel.app/ | head -1          # 200인지
E2E_BASE_URL=https://01-ryushin01.vercel.app bunx playwright test --project=offline   # 모든 화면 축
gh run list --limit 5                                          # 최근 CI
```

Vercel 대시보드(팀 `ryushin0s-projects`, 프로젝트 `01`)에서 마지막 배포가 READY인지 봅니다.

## 롤백

1. 문제가 생긴 배포의 직전 READY 배포를 Vercel에서 운영으로 되돌립니다(Promote / Instant Rollback).
2. 원인이 된 PR을 되돌리는 revert PR을 만들어 CI 통과 뒤 squash로 병합합니다. 직접 `main`에 푸시하지 않습니다.
3. 되돌린 배포가 READY인지, 주소가 200인지 다시 확인합니다.

## 자주 만나는 상황

| 증상                                      | 원인과 조치                                                                                                                                                               |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 병합했는데 배포가 안 올라옴               | Vercel Hobby 하루 100회 한도. 다음 날 배포(Vercel API `gitSource`로 다시 걸기)                                                                                            |
| 로그인이 갑자기 풀림, 주문이 안 보임      | 서버리스 인스턴스마다 DB가 따로이고 서버가 다시 시작되면 시드가 처음으로 돌아가는 데모의 정상 동작. 세션은 쿠키 캐시(24시간)와 `zo_demo_orders` 쿠키로 이어짐             |
| "데모 입장" 버튼이 안 보임                | `NEXT_PUBLIC_DEMO=0`으로 빌드됨. 비우거나 `1`로 되돌리고 다시 배포(빌드 때 박힘)                                                                                          |
| 운영(데모 아님)에서 서버가 시작 직후 멈춤 | `BETTER_AUTH_SECRET`이 없음. 32자 이상 값을 넣음                                                                                                                          |
| 상담이 "연결할 수 없음"                   | `NEXT_PUBLIC_REALTIME_URL`·`NEXT_PUBLIC_MQTT_URL`이 닿지 않음. 3초 뒤 브라우저 안 봇이 이어 답하는 것이 정상. 실시간 서버를 쓴다면 `CORS_ORIGINS`에 웹 주소가 있는지 확인 |
| 상품 이미지만 깨짐                        | `apps/web/public/products/<slug>.webp` 누락. `bun run --filter @01/web products:render <slug>`                                                                            |
| DB 스키마를 바꾼 뒤 시작 오류             | `bun run --filter @01/web db:generate`로 `drizzle/`과 `migrations.gen.ts`를 함께 다시 만들었는지 확인                                                                     |
| 시각 회귀만 실패                          | 기준 이미지(`apps/web/e2e/__screenshots__`)는 Linux CI 결과물로만 바꿈                                                                                                    |

## 사후 기록

SEV-1·2는 원인, 영향 시간, 조치, 재발 방지(테스트·검사 추가)를 PR 본문과 `CHANGELOG.md`의 수정 항목에 남깁니다. 버그를 고칠 때는 고치기 전에 실패하는 테스트를 함께 넣습니다.
