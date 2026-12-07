/**
 * 상담 전송 방식 테스트: 브라우저 안 봇의 순서(내 말 → 봇의 답)와, 서버에 닿지 않을 때 연결이 거부되는지.
 */
import { expect, test } from "bun:test";
import type { ChatMessage } from "@01/consult";
import { createLocalTransport, createSocketTransport } from "./transport";

test("브라우저 안 상담 봇은 내 메시지와 답을 차례로 보낸다", async () => {
  const received: ChatMessage[] = [];
  const typing: boolean[] = [];
  const transport = createLocalTransport(
    { onMessage: (message) => received.push(message), onTyping: (value) => typing.push(value) },
    5,
  );
  await transport.connect();
  transport.send({ sessionId: "session-test-1", text: "반품하고 싶어요", locale: "ko" });
  await new Promise((resolve) => setTimeout(resolve, 30));
  expect(received.map((message) => message.role)).toEqual(["user", "bot"]);
  expect(received[1]?.text).toContain("7일");
  expect(typing).toEqual([true, false]);
});

test("Socket.IO 서버에 닿지 않으면 연결이 거부된다(그 뒤 브라우저 봇으로 바뀜)", async () => {
  const transport = createSocketTransport("http://127.0.0.1:9", {
    onMessage: () => {},
    onTyping: () => {},
  });
  await expect(transport.connect()).rejects.toBeDefined();
  transport.close();
});
