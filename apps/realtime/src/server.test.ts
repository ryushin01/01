/**
 * 실시간 서버 통합 테스트. 실제로 서버를 빈 포트에 띄우고 Socket.IO·MQTT 클라이언트로 접속해 응답과 권한을 확인한다.
 * (함수 하나만 보는 단위 테스트와 달리, 여러 부품이 함께 도는지 보는 테스트다.)
 */
import { afterAll, beforeAll, expect, test } from "bun:test";
import { type ChatMessage, mqttTopics, socketEvents } from "@01/consult";
import mqtt from "mqtt";
import { io as connectSocket } from "socket.io-client";
import { canClientPublish, canClientSubscribe } from "./policy";
import { type RealtimeServer, startRealtimeServer } from "./server";

let server: RealtimeServer;

// 모든 테스트 전에 서버를 한 번 띄운다. 포트 0은 "빈 포트를 골라 달라"는 뜻이라 다른 프로그램과 부딪히지 않는다.
beforeAll(async () => {
  server = await startRealtimeServer({
    socketPort: 0,
    mqttWsPort: 0,
    mqttTcpPort: 0,
    corsOrigins: ["http://localhost:3000"],
    replyDelayMs: 10,
  });
});

// 모든 테스트가 끝나면 서버를 닫는다(닫지 않으면 테스트 프로세스가 끝나지 않는다).
afterAll(async () => {
  await server.close();
});

test("권한: 자기 세션의 in에만 보내고 out만 구독한다", () => {
  expect(canClientPublish("01/consult/session-1234/in")).toBe(true);
  expect(canClientPublish("01/consult/session-1234/out")).toBe(false);
  expect(canClientSubscribe("01/consult/session-1234/out")).toBe(true);
  expect(canClientSubscribe("01/consult/+/out")).toBe(false);
  expect(canClientSubscribe("#")).toBe(false);
});

test("Socket.IO로 보내면 내 메시지와 챗봇 응답을 받는다", async () => {
  const socket = connectSocket(`http://localhost:${server.ports.socket}`, {
    transports: ["websocket"],
  });
  const received: ChatMessage[] = [];
  const done = new Promise<void>((resolve) => {
    socket.on(socketEvents.message, (message: ChatMessage) => {
      received.push(message);
      if (received.length === 2) resolve();
    });
  });
  socket.emit(socketEvents.send, {
    sessionId: "socket-test-1",
    text: "배송 언제 와요?",
    locale: "ko",
  });
  await done;
  socket.disconnect();
  expect(received.map((message) => message.role)).toEqual(["user", "bot"]);
  expect(received[1]?.text).toContain("출고");
});

test("MQTT(WebSocket)로 보내면 out 토픽으로 챗봇 응답이 온다", async () => {
  const client = await mqtt.connectAsync(`ws://localhost:${server.ports.mqttWs}`);
  const sessionId = "mqtt-test-12";
  await client.subscribeAsync(mqttTopics.outbound(sessionId));
  const reply = new Promise<ChatMessage>((resolve) => {
    client.on("message", (_topic, payload) => resolve(JSON.parse(payload.toString())));
  });
  await client.publishAsync(
    mqttTopics.inbound(sessionId),
    JSON.stringify({ text: "넥타이 추천", locale: "ko" }),
  );
  const message = await reply;
  await client.endAsync();
  expect(message.role).toBe("bot");
  expect(message.products.length).toBeGreaterThan(0);
});

test("와일드카드 구독은 거부된다", async () => {
  const client = await mqtt.connectAsync(`mqtt://localhost:${server.ports.mqttTcp}`);
  try {
    await expect(client.subscribeAsync("01/consult/+/out")).rejects.toThrow();
  } finally {
    await client.endAsync(true);
  }
});
