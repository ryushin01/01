/**
 * 실시간 서버 부하 측정(로컬 전용, CI·운영에서는 돌리지 않는다).
 * 빈 포트로 서버를 띄우고 autocannon으로 상태 확인(/health)과 Socket.IO 연결 시작(polling handshake)에 부하를 준다.
 * 쓰는 법: bun run --filter @01/realtime load [초=10] [동시 연결=50]
 */
import autocannon from "autocannon";
import { z } from "zod";
import { startRealtimeServer } from "../src/server";

const [duration, connections] = z
  .tuple([
    z.coerce.number().int().positive().default(10),
    z.coerce.number().int().positive().default(50),
  ])
  .parse([process.argv[2], process.argv[3]]);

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

const rows: string[] = [];
for (const target of targets) {
  const result = await autocannon({ url: target.url, connections, duration });
  rows.push(
    `| ${target.name} | ${Math.round(result.requests.average)} | ${result.latency.p50} | ${result.latency.p99} | ${result.errors + result.non2xx} |`,
  );
}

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
