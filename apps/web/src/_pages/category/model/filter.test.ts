/**
 * 카테고리 목록 거르기·주소 만들기 테스트
 */
import { expect, test } from "bun:test";
import { PRODUCTS, salePrice } from "@01/catalog";
import { filterProducts, listingQuery, parsePriceRange, parseStyle } from "./filter";

test("주소의 가격대·스타일 값은 아는 값만 받는다", () => {
  expect(parsePriceRange("under-100k")).toBe("under-100k");
  expect(parsePriceRange("free")).toBe("all");
  expect(parsePriceRange(null)).toBe("all");
  expect(parseStyle("bold")).toBe("bold");
  expect(parseStyle("loud")).toBeNull();
  expect(parseStyle(undefined)).toBeNull();
});

test("가격대는 할인가로, 스타일은 상품의 스타일 목록으로 거른다", () => {
  const cheap = filterProducts(PRODUCTS, { price: "under-100k", style: null });
  expect(cheap.length).toBeGreaterThan(0);
  expect(cheap.every((product) => salePrice(product) < 100_000)).toBe(true);

  const boldMid = filterProducts(PRODUCTS, { price: "100k-300k", style: "bold" });
  expect(
    boldMid.every((product) => {
      const price = salePrice(product);
      return price >= 100_000 && price < 300_000 && product.styles.includes("bold");
    }),
  ).toBe(true);

  // 세 가격대를 합치면 전체와 같다(빠지거나 겹치는 상품이 없다).
  const total = (["under-100k", "100k-300k", "over-300k"] as const)
    .map((price) => filterProducts(PRODUCTS, { price, style: null }).length)
    .reduce((sum, count) => sum + count, 0);
  expect(total).toBe(PRODUCTS.length);
  expect(filterProducts(PRODUCTS, { price: "all", style: null })).toHaveLength(PRODUCTS.length);
});

test("목록 주소는 기본값을 빼고 만든다", () => {
  expect(listingQuery({ sort: "popular", price: "all", style: null })).toBe("");
  expect(listingQuery({ sort: "price-asc", price: "all", style: "bold" })).toBe(
    "?sort=price-asc&style=bold",
  );
  expect(listingQuery({ sort: "popular", price: "over-300k", style: null })).toBe(
    "?price=over-300k",
  );
});
