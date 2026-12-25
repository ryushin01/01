# 배포

## 환경

| 환경            | 주소                                 | 내용                                                                                                     |
| --------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| 운영(공개 데모) | https://01-shop-ryushin01.pages.dev/ | Cloudflare Pages 프로젝트 `01-shop-ryushin01`(정적 사이트), `main` 병합 때 자동(`deploy.yml`)            |
| 미리보기        | 없음                                 | PR마다 CI가 같은 정적 빌드를 E2E·Lighthouse로 검사합니다                                                 |
| 로컬            | http://localhost:3000                | `bun install` → `bun run dev:web`(정적 결과 확인은 `bun run build` → `bun run --filter @01/web preview`) |

공개 데모는 서버가 없습니다. `bun run build`(데모 모드)가 Next.js 정적 내보내기를 한국어판(`/`)·영어판(`/en`) 두 번 돌려 `apps/web/out/`에 합치고, Pages가 읽는 `out/_headers`(보안 헤더, 서버 모드와 같은 값: `src/shared/config/security-headers.ts`)와 `out/_redirects`(브라우저에서 생긴 주문 번호 `/orders/ord-*` → `/orders/_`)를 씁니다. 2026-12-06 Vercel 팀이 무료 사용량 초과로 일시 중지되어 옮겼습니다(옛 주소 `01-ryushin01.vercel.app`).

## 배포 명령

```bash
bun run deploy   # = BETTER_AUTH_URL=https://01-shop-ryushin01.pages.dev bun run build → wrangler pages deploy out --project-name 01-shop-ryushin01 --branch main
```

`main`에 푸시(병합)되면 `.github/workflows/deploy.yml`이 같은 명령을 돕니다. 저장소 시크릿 `CLOUDFLARE_API_TOKEN`(Workers·Pages 편집 권한)과 `CLOUDFLARE_ACCOUNT_ID`를 쓰고, 없으면 무엇이 없는지 알리고 실패합니다. GitHub `production` 환경은 `main`에서만 쓸 수 있습니다. 손으로 다시 올리려면 Actions에서 Deploy를 `main`으로 실행(`workflow_dispatch`, 다른 브랜치를 고르면 배포 잡이 건너뜀)하거나, `wrangler login`(OAuth)이 된 Mac에서 `bun run deploy`를 돌립니다.

## 환경 변수(이름만, 예시는 `.env.example`)

| 이름                                               | 쓰는 곳                       | 운영 값                                                             |
| -------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------- |
| `NEXT_PUBLIC_DEMO`                                 | 클라이언트·서버(빌드 때 박힘) | 비움(공개 데모, 정적). `0`이면 서버 모드로 빌드                     |
| `BETTER_AUTH_URL`                                  | 빌드(메타데이터)·서버         | `https://01-shop-ryushin01.pages.dev`(`bun run deploy`가 넣음)      |
| `DEMO_LOCALE`                                      | 빌드                          | `scripts/build.ts`가 `ko`·`en`으로 넣음(직접 넣지 않음)             |
| `BETTER_AUTH_SECRET`                               | 서버(비밀값)                  | 공개 데모는 쓰지 않음. 서버 모드 운영은 32자 이상 필수              |
| `PGLITE_DATA_DIR`, `ADMIN_EMAILS`                  | 서버                          | 서버 모드만                                                         |
| `NEXT_PUBLIC_REALTIME_URL`, `NEXT_PUBLIC_MQTT_URL` | 클라이언트                    | 비움(브라우저 안 상담 봇). 실시간 서버를 따로 띄우면 두 주소만 넣음 |

비밀값은 `NEXT_PUBLIC_*`에 넣지 않습니다. 공개 데모 빌드에는 비밀값이 없습니다.

## 배포 전 확인

1. `bun run check`(린트·서식·타입·테스트·빌드·size-limit·E2E·Lighthouse)가 통과하는지. 이 저장소는 공개라 PR의 GitHub Actions(`.github/workflows/ci.yml`)도 같은 검사를 돌립니다.
2. 버전을 올렸다면 루트·모든 워크스페이스 `package.json`, README 배지, `CHANGELOG.md`가 맞는지.
3. PR을 squash로 병합하면 Deploy 워크플로가 배포합니다(`gh run list -w deploy.yml`로 확인).

## 배포 뒤 확인

- `wrangler pages deployment list --project-name 01-shop-ryushin01`에서 병합 커밋의 배포가 운영(`main`)인지.
- `curl -sI https://01-shop-ryushin01.pages.dev/`가 200이고 `content-security-policy`·`permissions-policy: camera=(self), ...` 헤더가 붙는지, 화면이 뜨는지.
- 배포본 검사: `E2E_BASE_URL=https://01-shop-ryushin01.pages.dev bunx playwright test --project=offline`(그 주소 밖 요청을 끊고 모든 화면 축을 엽니다).
- 배포가 끝난 직후 1~2분은 엣지에 새 판이 퍼지는 중일 수 있습니다. 배포본 검사가 한 번 실패하면 조금 뒤 다시 돌립니다.
- 릴리스: 태그·GitHub 릴리스 `vX.Y.Z`(제목도 같음, 대상은 병합 커밋 전체 SHA, 본문은 CHANGELOG의 해당 절). 그 뒤 버전 백업(`bash ~/Documents/Archive/Backup/backup.sh`)을 돌립니다.
- 화면이 바뀌었으면 README 스크린샷을 다시 찍습니다(`bun run --filter @01/web screenshots`, [DEVELOPMENT.md](docs/DEVELOPMENT.md)).

## 되돌리기

Cloudflare 대시보드에서 직전 배포로 롤백하거나 직전 릴리스 태그를 받아 `bun run deploy`를 돌립니다. 절차는 [docs/RUNBOOK.md](docs/RUNBOOK.md)의 "롤백"에 있습니다. Vercel로 되돌릴 수 있는 마지막 서버 판은 v1.4.0입니다(v1.5.0부터 공개 데모가 정적 사이트).

## DB 마이그레이션(서버 모드)

서버·DB(`apps/web/src/shared/db/`, `apps/web/drizzle/`, `migrations.gen.ts`, `apps/realtime`)를 바꾸는 PR은 배포 전 대표 승인 대상입니다(`AGENTS.md` 8절). 공개 데모(정적)는 서버 DB가 없고 브라우저 데모 DB(`shared/demo`)만 쓰므로 아래 절차가 해당하지 않습니다.

### 만들기

1. `apps/web/src/shared/db/schema.ts`를 고칩니다.
2. `bun run --filter @01/web db:generate`를 돌립니다. `drizzle-kit generate`가 `apps/web/drizzle/<번호>_<이름>.sql`과 `drizzle/meta/`를 만들고, 이어서 `scripts/embed-migrations.ts`가 그 SQL을 번들에 넣을 모듈 `src/shared/db/migrations.gen.ts`로 옮깁니다.
3. `drizzle/`의 새 SQL, `drizzle/meta/`, `migrations.gen.ts`를 같은 커밋에 넣습니다. 이미 병합된 마이그레이션 SQL은 고치지 않습니다(적용 기록이 이름으로만 남아 바뀐 내용이 다시 적용되지 않음).

### 운영에 적용(자동)

따로 돌리는 명령은 없습니다. 서버 모드(`NEXT_PUBLIC_DEMO=0`) 프로세스가 DB를 처음 열 때(`getDb()` → `shared/db/client.ts`) `shared/db/migrate.ts`가 `_migrations` 표에 없는 마이그레이션만 이름순으로 적용합니다. 마이그레이션 하나는 트랜잭션 하나라 중간에 실패하면 그 마이그레이션은 통째로 되돌려지고 DB 요청이 오류가 납니다(다음 요청 때 다시 시도). 즉 새 판을 띄우고 첫 DB 요청이 들어오는 순간 운영 DB가 바뀝니다.

### 적용 전 확인

- `drizzle/`의 SQL과 `migrations.gen.ts`를 함께 커밋했는지(`migrations.gen.ts`가 빠지면 새 SQL이 적용되지 않음).
- 생성된 SQL을 직접 읽어 파괴적 변경(`DROP TABLE`·`DROP COLUMN`, 열 형식 변경, 기존 행이 있는데 기본값 없는 `NOT NULL` 추가)이 있는지. 있으면 PR 본문에 적고 대표 승인을 받습니다. 열 이름 바꾸기·삭제는 한 번에 하지 않고 "새 열 추가 → 코드 전환 → 옛 열 삭제"로 나눕니다.
- 운영 데이터 백업: 서버 프로세스를 멈춘 뒤 `PGLITE_DATA_DIR`(기본 `.pglite`) 폴더를 통째로 복사합니다(PGlite는 프로세스 안 DB라 도는 중에 복사하면 깨질 수 있음).
- 로컬에서 백업 사본으로 서버 모드를 띄워(`NEXT_PUBLIC_DEMO=0`, `PGLITE_DATA_DIR=<사본>`) 적용이 끝나는지와 주요 화면(로그인·주문·관리)을 확인합니다.

### 되돌리기

down 마이그레이션은 없습니다(`migrate.ts`는 앞으로만 적용). 되돌릴 때는 아래 가운데 하나를 씁니다.

- **앞으로 고치기(기본)**: `schema.ts`를 원하는 상태로 다시 고치고 `db:generate`로 새 마이그레이션을 만들어 배포합니다. 적용된 마이그레이션 SQL·`_migrations` 행은 지우지 않습니다.
- **백업 복원(데이터가 망가졌을 때)**: 서버를 멈추고 `PGLITE_DATA_DIR`을 적용 전 백업으로 바꾼 뒤, 그 마이그레이션이 들어가기 전 판(직전 릴리스 태그)의 코드로 다시 띄웁니다. 새 판 코드로 띄우면 같은 마이그레이션이 다시 적용됩니다. 백업 뒤에 생긴 데이터는 잃으므로 대표 승인을 받습니다.

## 제한

- Cloudflare Pages 무료: 배포 한 번에 파일 2만 개, 파일 하나 25 MiB까지. 지금 한 번에 약 1,200개입니다.
- 공개 데모는 정적 사이트라 Socket.IO·MQTT 서버를 띄울 수 없어 상담은 브라우저 안 상담 봇입니다.
- 서버 모드(`NEXT_PUBLIC_DEMO=0`, Better Auth + PGlite)는 Node가 도는 호스트에서 `bun run build` → `bun run --filter @01/web start`로 띄웁니다(`BETTER_AUTH_SECRET` 필수). Cloudflare Workers 무료(요청당 CPU 10ms)로는 PGlite를 띄울 수 없어 공개 데모를 정적으로 바꿨습니다. 실시간 서버는 Bun이 도는 별도 호스트에서 `bun run --filter @01/realtime start`로 띄웁니다.
- 번들 분석: `bun run analyze`(webpack 빌드, `apps/web/.next/analyze/*.html`). Turbopack 기본 빌드에는 `bunx next analyze`도 쓸 수 있습니다.
