/**
 * 돌려 보기: 어느 쪽으로 몇 바퀴를 돌려도 맞는 장면이 나오는지.
 */
import { expect, test } from "bun:test";
import { frameOf, framePosition } from "./turn";

test("한 바퀴를 넘거나 거꾸로 돌려도 장면이 이어진다", () => {
  expect([0, 15, 16, -1, -17].map(frameOf)).toEqual([0, 15, 0, 15, 15]);
});

test("첫 장면은 왼쪽 위, 마지막 장면은 오른쪽 아래에 있다", () => {
  expect(framePosition(0)).toBe("0% 0%");
  expect(framePosition(15)).toBe("100% 100%");
});
