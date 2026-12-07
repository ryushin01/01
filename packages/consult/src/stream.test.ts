/**
 * 답변 흘려보내기 테스트: 조각을 합치면 원문이 되는지, 중단 신호에 멈추는지.
 */
import { expect, test } from "bun:test";
import { splitChunks, streamReply } from "./stream";

/**
 * 비동기로 하나씩 나오는 값을 배열로 모으는 도우미
 */
async function collect(iterable: AsyncIterable<string>): Promise<string[]> {
  const chunks: string[] = [];
  for await (const chunk of iterable) chunks.push(chunk);
  return chunks;
}

test("단어 단위로 순서대로 흘려 보내고 합치면 원문이 된다", async () => {
  const text = "반품은 7일 안에\n가능합니다.  감사합니다";
  const chunks = await collect(streamReply(text));
  expect(chunks.length).toBeGreaterThan(3);
  expect(chunks[0]).toBe("반품은 ");
  expect(chunks.join("")).toBe(text);
});

test("빈 문자열은 아무것도 내보내지 않는다", async () => {
  expect(await collect(streamReply(""))).toEqual([]);
});

test("앞쪽 공백도 잃지 않는다", () => {
  expect(splitChunks("  안녕 하세요").join("")).toBe("  안녕 하세요");
});

test("중단 신호가 오면 멈춘다", async () => {
  const controller = new AbortController();
  const received: string[] = [];
  for await (const chunk of streamReply("하나 둘 셋 넷", {
    delayMs: 1,
    signal: controller.signal,
  })) {
    received.push(chunk);
    controller.abort();
  }
  expect(received).toEqual(["하나 "]);
});
