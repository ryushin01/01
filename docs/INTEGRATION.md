# 외부 연동

01이 연결하는 것은 인증 라이브러리(서버 모드)와 실시간 상담 서버뿐이며, 모두 없어도 화면이 깨지지 않게 대체 경로를 둡니다. 외부 CDN·웹 폰트·지도 타일은 쓰지 않습니다.

## 인증(Better Auth)

- 서버 모드(`NEXT_PUBLIC_DEMO=0`)에서만 씁니다. 공개 데모(정적)는 서버가 없어 같은 화면이 `shared/auth/client.demo.ts`(브라우저 데모 세션, 비밀번호는 SHA-256 해시로만 저장)를 씁니다.
- 설정: `apps/web/src/shared/auth/server.ts`. 이메일·비밀번호(최소 8자, 가입하면 바로 로그인), Drizzle 어댑터(PGlite), `nextCookies` 플러그인.
- 사용자 표에 `role`(`customer`·`admin`)을 더했습니다. `ADMIN_EMAILS`(쉼표 구분)에 적은 이메일로 가입하면 관리자입니다.
- 세션은 쿠키이며 쿠키 캐시는 5분입니다. 핸들러는 `app/api/auth/[...all]/route.server.ts`(서버 모드에서만 라우트)입니다.
- 서명 비밀값: `BETTER_AUTH_SECRET`. 로컬에서 비우면 서버가 켜질 때마다 새 값, 운영에서 비우면 오류로 멈춥니다.
- 기준 주소: `BETTER_AUTH_URL`(비우면 `VERCEL_*` 시스템 변수의 주소나 `http://localhost:3000`). 서버 모드를 Vercel에 올리는 경우 로그인 허용 출처에 운영 별칭과 `VERCEL_*` 배포 주소가 들어갑니다(`shared/config/origins.ts`. 지금 공개 데모는 Cloudflare Pages의 정적 사이트라 이 경로를 쓰지 않습니다).

## 실시간 상담(Socket.IO · MQTT, 선택)

- 서버: `apps/realtime`(`bun run dev:realtime`). 포트 `SOCKET_PORT`(4001), `MQTT_WS_PORT`(4002), `MQTT_TCP_PORT`(1883), 허용 출처 `CORS_ORIGINS`(기본 `http://localhost:3000`, 쉼표로 여러 개). 상태 확인은 Socket.IO 포트의 `GET /health`(`{ "ok": true }`).
- 웹 연결: `NEXT_PUBLIC_REALTIME_URL`(Socket.IO 주소)과 `NEXT_PUBLIC_MQTT_URL`(MQTT over WebSocket 주소). 둘 다 비면 처음부터 브라우저 안 상담 봇입니다.
- Socket.IO 이벤트: `consult:send`(손님 → 서버), `consult:message`, `consult:typing`(서버 → 손님). 이름과 메시지 스키마는 `packages/consult/src/protocol.ts`.
- MQTT 토픽: 손님은 `01/consult/<세션>/in`에만 보내고 `01/consult/<세션>/out`만 구독합니다. 세션 ID는 영문·숫자·`-` 8~64자이며 와일드카드 구독은 SUBACK 128로 거부합니다.
- 응답은 `packages/consult`의 `replyTo`(규칙 기반)가 만들고 서버와 브라우저 안 봇이 같은 함수를 씁니다.
- 장애 처리: 서버가 없거나 3초 안에 연결되지 않으면 `role="status"`로 "연결할 수 없음"을 알리고 데모 대화를 보여 준 뒤 브라우저 안 봇이 이어서 답합니다. 공개 데모(정적 사이트)는 상시 연결 서버가 없어 항상 이 경로입니다.
- 보안 헤더의 `connect-src`에는 위 두 주소의 출처만 더해집니다(`shared/config/security-headers.ts`, 서버 모드는 `next.config.ts`, 공개 데모는 빌드가 만든 `out/_headers`).

## 배포(Cloudflare Pages)

`main`에 병합되면 `.github/workflows/deploy.yml`이 저장소 시크릿 `CLOUDFLARE_API_TOKEN`·`CLOUDFLARE_ACCOUNT_ID`로 `wrangler pages deploy`를 돌립니다. 절차와 확인은 [DEPLOYMENT.md](../DEPLOYMENT.md)에 있습니다.

## 얼굴 인식 모델(외부 연동 아님)

선글라스 가상 착용의 TensorFlow.js와 BlazeFace 모델은 번들과 `apps/web/public/models/blazeface/`에 들어 있어 외부 주소로 요청하지 않습니다. 카메라 영상도 브라우저 밖으로 나가지 않습니다.

## 결제

시험 결제만 있습니다. 대행사 연결부(`PaymentGateway`)의 설명은 [API.md](API.md)에 있습니다.
