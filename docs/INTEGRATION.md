# 외부 연동

01이 연결하는 것은 인증 라이브러리와 실시간 상담 서버뿐이며, 모두 없어도 화면이 깨지지 않게 대체 경로를 둡니다. 외부 CDN·웹 폰트·지도 타일은 쓰지 않습니다.

## 인증(Better Auth)

- 설정: `apps/web/src/shared/auth/server.ts`. 이메일·비밀번호(최소 8자, 가입하면 바로 로그인), Drizzle 어댑터(PGlite), `nextCookies` 플러그인.
- 사용자 표에 `role`(`customer`·`admin`)을 더했습니다. `ADMIN_EMAILS`(쉼표 구분)에 적은 이메일로 가입하면 관리자입니다.
- 세션은 쿠키이며 쿠키 캐시는 운영 5분, 데모 24시간입니다. 데모는 인스턴스마다 DB가 따로라 같은 서명 키(`DEMO_SESSION_SECRET`, 코드에 공개된 값)로 서명해 어느 인스턴스에서도 로그인이 유지되고, 쿠키로 알게 된 사용자를 그 인스턴스 DB에 채웁니다(`ensureUserRow`).
- 서명 비밀값: `BETTER_AUTH_SECRET`. 데모에서 비우면 공개된 데모 키, 데모가 아닌 로컬에서 비우면 서버가 켜질 때마다 새 값, 데모가 아닌 운영에서 비우면 오류로 멈춥니다.
- 기준 주소: `BETTER_AUTH_URL`(비우면 Vercel 주소나 `http://localhost:3000`). 로그인 허용 출처에는 운영 별칭과 `VERCEL_*` 배포 주소가 들어갑니다.

## 실시간 상담(Socket.IO · MQTT, 선택)

- 서버: `apps/realtime`(`bun run dev:realtime`). 포트 `SOCKET_PORT`(4001), `MQTT_WS_PORT`(4002), `MQTT_TCP_PORT`(1883), 허용 출처 `CORS_ORIGINS`(기본 `http://localhost:3000`).
- 웹 연결: `NEXT_PUBLIC_REALTIME_URL`(Socket.IO 주소)과 `NEXT_PUBLIC_MQTT_URL`(MQTT over WebSocket 주소). 둘 다 비면 처음부터 브라우저 안 상담 봇입니다.
- Socket.IO 이벤트: `consult:send`(손님 → 서버), `consult:message`, `consult:typing`(서버 → 손님). 이름과 메시지 스키마는 `packages/consult/src/protocol.ts`.
- MQTT 토픽: 손님은 `01/consult/<세션>/in`에만 보내고 `01/consult/<세션>/out`만 구독합니다. 세션 ID는 영문·숫자·`-` 8~64자이며 와일드카드 구독은 SUBACK 128로 거부합니다.
- 응답은 `packages/consult`의 `replyTo`(규칙 기반)가 만들고 서버와 브라우저 안 봇이 같은 함수를 씁니다.
- 장애 처리: 서버가 없거나 3초 안에 연결되지 않으면 `role="status"`로 "연결할 수 없음"을 알리고 데모 대화를 보여 준 뒤 브라우저 안 봇이 이어서 답합니다. 공개 데모(Vercel 서버리스)는 상시 연결 서버를 띄울 수 없어 항상 이 경로입니다.
- 보안 헤더의 `connect-src`에는 위 두 주소의 출처만 더해집니다(`next.config.ts`).

## 결제

시험 결제만 있습니다. 대행사 연결부(`PaymentGateway`)의 설명은 [API.md](API.md)에 있습니다.
