# 배포

## 환경

| 환경            | 주소                             | 내용                                                                                      |
| --------------- | -------------------------------- | ----------------------------------------------------------------------------------------- |
| 운영(공개 데모) | https://01-ryushin01.vercel.app/ | Vercel 프로젝트 `01`(팀 `ryushin0s-projects`), 루트 폴더 `apps/web`, `main` 푸시마다 배포 |
| 미리보기        | 없음                             | `apps/web/vercel.json`이 `main`만 배포하고 PR 미리보기는 끕니다                           |
| 로컬            | http://localhost:3000            | `bun install` → `bun run dev:web`                                                         |

설치 명령은 `bun install --frozen-lockfile`입니다(`apps/web/vercel.json`).

## 환경 변수(이름만, 예시는 `.env.example`)

| 이름                                               | 쓰는 곳                       | 운영 값                                                                |
| -------------------------------------------------- | ----------------------------- | ---------------------------------------------------------------------- |
| `NEXT_PUBLIC_DEMO`                                 | 클라이언트·서버(빌드 때 박힘) | `1`(공개 데모). 비우면 켜지고 `0`일 때만 끔                            |
| `BETTER_AUTH_URL`                                  | 서버                          | `https://01-ryushin01.vercel.app`                                      |
| `BETTER_AUTH_SECRET`                               | 서버(비밀값)                  | 데모 운영은 비움(공개 데모 키 사용). 데모가 아닌 운영은 32자 이상 필수 |
| `PGLITE_DATA_DIR`, `ADMIN_EMAILS`                  | 서버                          | 데모가 아닐 때만                                                       |
| `NEXT_PUBLIC_REALTIME_URL`, `NEXT_PUBLIC_MQTT_URL` | 클라이언트                    | 비움(브라우저 안 상담 봇). 실시간 서버를 따로 띄우면 두 주소만 넣음    |

비밀값은 `NEXT_PUBLIC_*`에 넣지 않습니다. 지금 Vercel 환경 변수는 `NEXT_PUBLIC_DEMO`와 `BETTER_AUTH_URL`뿐이고 비밀값은 없습니다.

## 배포 전 확인

1. `bun run check`(린트·서식·타입·테스트·빌드·size-limit·E2E·Lighthouse)가 통과하는지. 이 저장소는 공개라 PR의 GitHub Actions(`.github/workflows/ci.yml`)도 같은 검사를 돌립니다.
2. 버전을 올렸다면 루트·모든 워크스페이스 `package.json`, README 배지, `CHANGELOG.md`가 맞는지.
3. PR을 squash로 병합하면 `main` 푸시로 Vercel이 배포합니다.

## 배포 뒤 확인

- Vercel 배포가 병합 커밋에서 READY인지.
- `curl -sI https://01-ryushin01.vercel.app/`가 200인지, 화면이 뜨는지.
- 배포본 검사: `E2E_BASE_URL=https://01-ryushin01.vercel.app bunx playwright test --project=offline`(그 주소 밖 요청을 끊고 모든 화면 축을 엽니다).
- 릴리스: 태그·GitHub 릴리스 `vX.Y.Z`(대상은 병합 커밋 전체 SHA, 본문은 CHANGELOG의 해당 절).

## 제한

- Vercel Hobby는 계정 전체 하루 100회 배포 한도가 있습니다. 한도에 걸리면 병합·릴리스까지만 하고 다음 날 반영합니다(Vercel API `POST /v13/deployments`의 `gitSource`로 다시 걸 수 있음).
- 서버리스에서는 Socket.IO·MQTT 서버를 띄울 수 없어 공개 데모의 상담은 브라우저 안 상담 봇입니다. 실시간 서버는 Bun이 도는 별도 호스트에서 `bun run --filter @01/realtime start`로 띄웁니다.
- 번들 분석: `bun run analyze`(webpack 빌드, `apps/web/.next/analyze/*.html`). Turbopack 기본 빌드에는 `bunx next analyze`도 쓸 수 있습니다.
