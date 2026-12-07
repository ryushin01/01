/**
 * 상품 패키지 테스트: 상품 데이터가 스키마를 지키는지, 가격·페이지 나누기·추천 규칙이 맞는지.
 * 상품 48개를 손으로 적었으므로 "모든 상품이 스키마를 통과하는지"를 테스트가 대신 지켜 준다(오타·빠진 칸 방지).
 */
import { describe, expect, test } from "bun:test";
import {
  CATEGORIES,
  discountedIn,
  findProduct,
  PRODUCTS,
  paginate,
  productSchema,
  recommend,
  salePrice,
} from "./index";

describe("상품 데이터", () => {
  test("모든 상품이 스키마를 통과하고 slug가 겹치지 않는다", () => {
    for (const product of PRODUCTS) productSchema.parse(product);
    expect(new Set(PRODUCTS.map((product) => product.slug)).size).toBe(PRODUCTS.length);
  });

  test("카테고리마다 8개씩 있고, 렌더 종류가 카테고리와 같다", () => {
    for (const category of CATEGORIES) {
      const items = PRODUCTS.filter((product) => product.category === category);
      expect(items).toHaveLength(8);
      for (const item of items) expect(item.render.kind).toBe(category);
    }
  });
});

test("할인가는 100원 단위로 내린다", () => {
  expect(salePrice({ price: 289000, discountRate: 20 })).toBe(231200);
  expect(salePrice({ price: 99000, discountRate: 0 })).toBe(99000);
});

test("이벤트 목록은 할인 상품만 할인율 순서로", () => {
  const items = discountedIn("ties");
  expect(items.every((item) => item.discountRate > 0)).toBe(true);
  const rates = items.map((item) => item.discountRate);
  expect(rates).toEqual([...rates].sort((a, b) => b - a));
});

describe("paginate", () => {
  const list = Array.from({ length: 7 }, (_, index) => index);
  test("페이지를 자른다", () => {
    expect(paginate(list, 2, 3)).toEqual({ items: [3, 4, 5], page: 2, totalPages: 3, total: 7 });
  });
  test("범위를 벗어나면 가장 가까운 페이지로", () => {
    expect(paginate(list, 99, 3).page).toBe(3);
    expect(paginate(list, -1, 3).page).toBe(1);
    expect(paginate([], 1, 3)).toEqual({ items: [], page: 1, totalPages: 1, total: 0 });
  });
});

describe("recommend", () => {
  test("슈트를 보면 넥타이·반지를 먼저 추천한다", () => {
    const result = recommend({ basedOn: ["meridian-navy-suit"], limit: 4 });
    expect(result.every((item) => ["ties", "rings"].includes(item.product.category))).toBe(true);
    expect(result.some((item) => item.product.slug === "meridian-navy-suit")).toBe(false);
  });

  test("예산을 넘는 상품은 빼고 상황이 맞는 상품을 고른다", () => {
    const result = recommend({ occasion: "wedding", budget: 100000, limit: 10 });
    expect(result.length).toBeGreaterThan(0);
    for (const item of result) {
      expect(salePrice(item.product)).toBeLessThanOrEqual(100000);
    }
    expect(result[0]?.reasons).toContain("occasion");
  });

  test("findProduct는 없는 slug에 undefined", () => {
    expect(findProduct("nope")).toBeUndefined();
    expect(findProduct("orbit-01-black")?.category).toBe("sunglasses");
  });
});
