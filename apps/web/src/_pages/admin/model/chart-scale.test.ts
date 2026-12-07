/**
 * 차트 눈금 계산 테스트
 */
import { expect, test } from "bun:test";
import { labelIndexes, niceScale } from "./chart-scale";

test("niceScale: 1·2·5 간격으로 최댓값을 덮는다", () => {
  expect(niceScale(1_234_000)).toEqual({
    top: 1_500_000,
    ticks: [0, 500_000, 1_000_000, 1_500_000],
  });
  expect(niceScale(80_000).top).toBe(80_000);
  expect(niceScale(0)).toEqual({ top: 1, ticks: [0, 1] });
});

test("labelIndexes: 적으면 모두, 많으면 처음·끝을 넣고 고르게 고른다", () => {
  expect(labelIndexes(5)).toEqual([0, 1, 2, 3, 4]);
  const thirty = labelIndexes(30);
  expect(thirty[0]).toBe(0);
  expect(thirty.at(-1)).toBe(29);
  expect(thirty.length).toBeLessThanOrEqual(8);
});
