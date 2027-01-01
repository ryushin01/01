/**
 * 사진 벽의 순서와 자리: 384장이 빠짐없이 놓이고, 기준대로 늘어서고, 끝없이 이어지는지.
 */
import { expect, test } from "bun:test";
import { PRODUCTS } from "@01/catalog";
import { TONES } from "./tone";
import {
  arrange,
  COLUMNS,
  CRITERIA,
  dialMarks,
  groupOf,
  indexAt,
  photosOf,
  placeOf,
  ROWS,
} from "./wall";

const photos = photosOf(PRODUCTS);

test("벽의 칸 수와 사진 수가 같아 빈칸도 되풀이도 없다", () => {
  expect(photos).toHaveLength(ROWS * COLUMNS);
  expect(new Set(photos.map(({ id }) => id)).size).toBe(photos.length);
});

test.each([...CRITERIA])("%s: 사진이 빠지지 않고 값의 차례대로 늘어선다", (criterion) => {
  const ordered = arrange(photos, criterion);
  expect(new Set(ordered).size).toBe(photos.length);
  const groups = ordered.map((photo) => groupOf(photo, criterion));
  expect(groups).toEqual([...groups].sort((a, b) => a - b));
  expect(groups.every((group) => group >= 0)).toBe(true);
});

test("오른쪽·아래 끝을 넘으면 처음으로 이어진다", () => {
  expect(indexAt(COLUMNS, 0)).toBe(0);
  expect(indexAt(-1, -1)).toBe(photos.length - 1);
});

test("사진을 찾아갈 때 지금 보는 곳에서 가장 가까운 칸을 고른다", () => {
  expect(placeOf(0, { x: COLUMNS - 1, y: 0 })).toEqual({ x: COLUMNS, y: 0 });
  expect(placeOf(ROWS * 3 + 2, { x: 0, y: 0 })).toEqual({ x: 3, y: 2 });
});

test("다이얼 눈금은 카테고리 여섯 개를 차례대로 적는다", () => {
  const marks = dialMarks(arrange(photos, "category"), "category");
  expect(marks.map(({ photo }) => photo.product.category)).toEqual([
    "sunglasses",
    "suits",
    "ties",
    "bracelets",
    "rings",
    "necklaces",
  ]);
});

test("상품마다 대표 색이 정해진다", () => {
  for (const { tone } of photos) expect(TONES).toContain(tone);
  expect(photos.find(({ product }) => product.slug === "meridian-navy-suit")?.tone).toBe("blue");
  expect(photos.find(({ product }) => product.slug === "solid-forest-tie")?.tone).toBe("green");
});
