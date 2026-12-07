/**
 * 실시간 서버 부하 측정(로컬 전용. CI·운영에서는 돌리지 않는다).
 * 빈 포트로 서버를 띄우고 autocannon(HTTP 부하 도구)으로 상태 확인(/health)과
 * Socket.IO 연결 시작(polling handshake)에 요청을 쏟아부어 초당 처리량과 지연을 잰다.
 * 쓰는 법: bun run --filter @01/realtime load [초=10] [동시 연결=50]
 */
import autocannon from "autocannon";
import { z } from "zod";
import { startRealtimeServer } from "../src/server";

// 명령줄 인자 두 개(초, 동시 연결 수)를 숫자로 바꾸며 검사한다. tuple은 "자리마다 타입이 정해진 배열"이다.
const [duration, connections] = z
  .tuple([
    z.coerce.number().int().positive().default(10),
    z.coerce.number().int().positive().default(50),
  ])
  .parse([process.argv[2], process.argv[3]]);

// 포트 0 = 빈 포트. 측정에 방해되지 않게 봇의 답 지연은 0으로 둔다.
const server = await startRealtimeServer({
  socketPort: 0,
  mqttWsPort: 0,
  mqttTcpPort: 0,
  corsOrigins: ["http://localhost:3000"],
  replyDelayMs: 0,
});
const base = `http://127.0.0.1:${server.ports.socket}`;

const targets = [
  { name: "상태 확인 /health", url: `${base}/health` },
  { name: "Socket.IO 연결 시작", url: `${base}/socket.io/?EIO=4&transport=polling` },
];

// 대상마다 차례로 측정해 표의 한 줄로 만든다. p50은 중앙값, p99는 느린 쪽 1%의 지연이다.
const rows: string[] = [];
for (const target of targets) {
  const result = await autocannon({ url: target.url, connections, duration });
  rows.push(
    `| ${target.name} | ${Math.round(result.requests.average)} | ${result.latency.p50} | ${result.latency.p99} | ${result.errors + result.non2xx} |`,
  );
}

// 마크다운 표로 찍는다(터미널에서 바로 읽거나 문서에 붙이기 좋다).
console.log(
  [
    `\n실시간 서버 부하(${duration}초, 동시 연결 ${connections})`,
    "| 대상 | 초당 요청 | 지연 p50(ms) | 지연 p99(ms) | 오류·비2xx |",
    "| --- | --- | --- | --- | --- |",
    ...rows,
  ].join("\n"),
);
await server.close();
process.exit(0);
