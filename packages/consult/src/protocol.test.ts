/**
 * 상담 프로토콜 테스트: 세션 ID·메시지 검사와 MQTT 토픽에서 세션 ID 꺼내기.
 */
import { expect, test } from "bun:test";
import { clientMessageSchema, mqttTopics, sessionIdFromInboundTopic } from "./protocol";

test("세션 ID에 MQTT 와일드카드가 섞이면 거부한다", () => {
  const result = clientMessageSchema.safeParse({ sessionId: "abc/+/#xx", text: "hi" });
  expect(result.success).toBe(false);
});

test("빈 메시지는 거부하고 언어는 기본 ko", () => {
  expect(clientMessageSchema.safeParse({ sessionId: "session-1234", text: "  " }).success).toBe(
    false,
  );
  expect(clientMessageSchema.parse({ sessionId: "session-1234", text: "안녕" }).locale).toBe("ko");
});

test("수신 토픽에서 세션 ID를 꺼낸다", () => {
  expect(sessionIdFromInboundTopic(mqttTopics.inbound("session-1234"))).toBe("session-1234");
  expect(sessionIdFromInboundTopic("01/consult/x/out")).toBeNull();
});
