/**
 * 데모 플래그 해석 테스트: 비었으면 데모, "0"이면 서버 모드.
 */
import { expect, test } from "bun:test";
import { isDemoFlag } from "./env";

test("데모 플래그가 비었으면 데모 모드로 켜진다(.env 없이 받아서 실행)", () => {
  expect(isDemoFlag(undefined)).toBe(true);
  expect(isDemoFlag("1")).toBe(true);
});

test('데모 플래그가 "0"이면 원래 동작(파일 DB·데모 입장 없음)으로 돌아간다', () => {
  expect(isDemoFlag("0")).toBe(false);
});
