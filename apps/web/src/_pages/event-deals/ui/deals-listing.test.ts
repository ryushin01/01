import { expect, test } from "bun:test";
import { parsePage } from "./deals-listing";

test("쪽 번호: 숫자면 그대로, 없거나 숫자가 아니면 1쪽", () => {
  expect(parsePage("2")).toBe(2);
  expect(parsePage(undefined)).toBe(1);
  expect(parsePage(null)).toBe(1);
  expect(parsePage("abc")).toBe(1);
});
