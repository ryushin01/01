/**
 * 실시간 상담 서버의 시작 파일(`bun run dev:realtime`, `bun run --filter @01/realtime start`).
 * 환경 변수를 읽어 서버를 띄우고, 끄라는 신호가 오면 깨끗하게 닫는다.
 * 서버를 만드는 일은 server.ts에 있고 여기서는 "설정 읽기 + 실행"만 한다(테스트는 server.ts를 직접 부른다).
 */
import { z } from "zod";
import { startRealtimeServer } from "./server";

// 환경 변수는 모두 문자열이라 `z.coerce.number()`로 숫자로 바꾸면서 검사한다. 없으면 기본 포트를 쓴다.
const env = z
  .object({
    SOCKET_PORT: z.coerce.number().int().default(4001),
    MQTT_WS_PORT: z.coerce.number().int().default(4002),
    MQTT_TCP_PORT: z.coerce.number().int().default(1883),
    // Socket.IO에 접속을 허락할 웹 주소(쉼표로 여러 개)
    CORS_ORIGINS: z.string().default("http://localhost:3000"),
  })
  .parse(process.env);

// 맨 위 수준 await: 모듈(ESM)에서는 async 함수로 감싸지 않아도 await를 쓸 수 있다.
const server = await startRealtimeServer({
  socketPort: env.SOCKET_PORT,
  mqttWsPort: env.MQTT_WS_PORT,
  mqttTcpPort: env.MQTT_TCP_PORT,
  // "a.com, b.com" → ["a.com", "b.com"]
  corsOrigins: env.CORS_ORIGINS.split(",").map((origin) => origin.trim()),
});

console.log(
  `[realtime] Socket.IO :${server.ports.socket} · MQTT(ws) :${server.ports.mqttWs} · MQTT(tcp) :${server.ports.mqttTcp}`,
);

// Ctrl+C(SIGINT)나 호스트의 종료 신호(SIGTERM)가 오면 연결을 닫고 끝낸다.
// `void`는 "이 Promise의 결과를 일부러 기다리지 않는다"는 표시다.
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    void server.close().then(() => process.exit(0));
  });
}
