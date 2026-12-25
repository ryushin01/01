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

| 증상                                      | 원인과 조치                                                                                                                                                                                |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 병합했는데 배포가 안 올라옴               | Actions의 Deploy 실행 결과와 저장소 시크릿(`CLOUDFLARE_*`)을 확인. 다시 올리려면 Deploy를 `main`으로 수동 실행하거나(다른 브랜치는 건너뜀) 이 Mac에서 `bun run deploy`                     |
| 로그인이 풀림, 주문이 안 보임             | 데모 데이터는 브라우저(localStorage `01-demo-db`·`01-demo-session`)에만 있음. 다른 브라우저·사생활 보호 창·저장소 지움·"데모 데이터 초기화"면 시드로 돌아가는 것이 정상                    |
| 주문 상세 주소가 404                      | `out/_redirects`의 `/orders/ord-* /orders/_ 200` 규칙이 빠짐. `scripts/build.ts`로 다시 빌드·배포                                                                                          |
| "데모 입장" 버튼이 안 보임                | `NEXT_PUBLIC_DEMO=0`(서버 모드)으로 빌드됨. 비우거나 `1`로 되돌리고 다시 배포(빌드 때 박힘)                                                                                                |
| 운영(데모 아님)에서 서버가 시작 직후 멈춤 | `BETTER_AUTH_SECRET`이 없음. 32자 이상 값을 넣음                                                                                                                                           |
| 상담이 "연결할 수 없음"                   | `NEXT_PUBLIC_REALTIME_URL`·`NEXT_PUBLIC_MQTT_URL`이 닿지 않음. 3초 뒤 브라우저 안 봇이 이어 답하는 것이 정상. 실시간 서버를 쓴다면 `CORS_ORIGINS`에 웹 주소가 있는지 확인                  |
| 상품 이미지만 깨짐                        | `apps/web/public/products/<slug>.webp` 누락. `bun run --filter @01/web products:render <slug>`                                                                                             |
| DB 스키마를 바꾼 뒤 시작 오류             | `bun run --filter @01/web db:generate`로 `drizzle/`과 `migrations.gen.ts`를 함께 다시 만들었는지 확인                                                                                      |
| 시각 회귀만 실패                          | 기준 이미지(`apps/web/e2e/__screenshots__`)는 Linux CI 결과물로만 바꿈                                                                                                                     |
| 상품 카드를 눌러도 그림이 이어지지 않음   | 화면 전환(View Transitions)을 지원하지 않는 브라우저이거나 "동작 줄이기"가 켜진 것이 정상. 지원 브라우저인데 안 되면 한 화면에 같은 전환 이름이 두 번 있는지 확인(`ProductCard`의 `morph`) |
| 3D 화면을 오갈수록 느려짐                 | 화면을 떠날 때 `disposeStage`(`shared/lib/three`)가 불리는지 확인. 새 3D 화면도 이 도우미로 정리                                                                                           |
| 번들 크기가 주석만 고쳤는데 달라짐        | Turbopack이 주석을 포함한 원본 크기로 청크를 나눔. 실행 코드는 같으므로 `bun run check build`의 합계가 예산 안인지만 확인([DEVELOPMENT.md](DEVELOPMENT.md) "주석")                         |
| 배포 직후 배포본 검사가 한두 개 실패      | 엣지에 새 판이 퍼지는 중일 수 있음. 1~2분 뒤 다시 돌림                                                                                                                                     |
| 문서만 고친 PR이 병합되지 않음            | 필수 검사 `Lint · Format · Typecheck · Test`가 결과를 냈는지 확인. 잡 이름을 바꾸면 보호 규칙과 어긋나 막힘                                                                                |
| 필수 검사가 실패해 병합이 막힘            | `Lint · Format · Typecheck · Test`는 결과만 모음. 로그의 `changes=…` 줄에서 실패를 찾고 `바뀐 워크스페이스`·`정적 검사`·`Build · 번들 크기`·`E2E(…)` 중 그 잡의 로그를 확인                |
| Dependabot PR이 열려 있음                 | 그대로 병합하지 않음. 같은 변경을 직접 커밋한 PR로 반영하고 Dependabot PR은 닫음                                                                                                           |

## 사후 기록

SEV-1·2는 원인, 영향 시간, 조치, 재발 방지(테스트·검사 추가)를 PR 본문과 `CHANGELOG.md`의 수정 항목에 남깁니다. 버그를 고칠 때는 고치기 전에 실패하는 테스트를 함께 넣습니다.
