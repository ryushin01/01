/**
 * 상품 모델 테스트: 정렬, 주소 값 검사, 카테고리 요약.
 */
import { expect, test } from "bun:test";
import {
  categorySummary,
  PRODUCTS,
  parseCategory,
  parseSort,
  salePrice,
  sortProducts,
} from "./product";

test("정렬: 낮은 가격순은 할인가 기준", () => {
  const sorted = sortProducts(PRODUCTS, "price-asc");
  for (let index = 1; index < sorted.length; index += 1) {
    const previous = sorted[index - 1];
    const current = sorted[index];
    if (previous && current) expect(salePrice(previous)).toBeLessThanOrEqual(salePrice(current));
  }
});

test("주소의 정렬·카테고리 값은 허용된 것만 받는다", () => {
  expect(parseSort("discount")).toBe("discount");
  expect(parseSort("DROP TABLE")).toBe("popular");
  expect(parseCategory("rings")).toBe("rings");
  expect(parseCategory("shoes")).toBeNull();
});

test("카테고리 요약", () => {
  const summary = categorySummary("sunglasses");
  expect(summary.count).toBe(8);
  expect(summary.maxDiscount).toBe(35);
});
