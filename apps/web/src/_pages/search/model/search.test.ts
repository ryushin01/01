/**
 * 상품 검색 테스트
 */
import { expect, test } from "bun:test";
import { PRODUCTS } from "@01/catalog";
import { searchProducts, searchTerms } from "./search";

test("검색어는 낱말로 나누고 소문자로 맞춘다", () => {
  expect(searchTerms("  Navy   슈트 ")).toEqual(["navy", "슈트"]);
  expect(searchTerms("   ")).toEqual([]);
});

test("검색은 모든 낱말이 든 상품만 찾고, 빈 검색어는 아무것도 찾지 않는다", () => {
  expect(searchProducts(PRODUCTS, "")).toEqual([]);

  const navy = searchProducts(PRODUCTS, "NAVY");
  expect(navy.map((product) => product.slug)).toContain("meridian-navy-suit");

  // 두 낱말을 모두 만족해야 한다.
  const navySuit = searchProducts(PRODUCTS, "navy suit");
  expect(navySuit.length).toBeGreaterThan(0);
  expect(navySuit.every((product) => product.category === "suits")).toBe(true);

  expect(searchProducts(PRODUCTS, "없는상품이름xyz")).toEqual([]);
});

test("카테고리의 화면 이름으로도 찾는다", () => {
  const label = (category: string) => (category === "rings" ? "반지" : category);
  const rings = searchProducts(PRODUCTS, "반지", label);
  expect(rings.length).toBeGreaterThanOrEqual(
    PRODUCTS.filter((p) => p.category === "rings").length,
  );
});
