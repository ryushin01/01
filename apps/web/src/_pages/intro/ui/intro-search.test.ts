import { expect, test } from "bun:test";
import { type SearchItem, searchItems } from "./intro-search";

const items: SearchItem[] = [
  { slug: "orbit-01", category: "sunglasses", name: { ko: "오르빗 01", en: "Orbit 01" } },
  { slug: "meridian", category: "suits", name: { ko: "메리디안", en: "Meridian" } },
  { slug: "nebula", category: "sunglasses", name: { ko: "네뷸라 캣", en: "Nebula Cat" } },
];
const label = (category: string) => (category === "sunglasses" ? "선글라스" : "슈트");

test("빈 검색어는 아무것도 찾지 않는다", () => {
  expect(searchItems(items, "  ", label)).toEqual([]);
});

test("상품 이름은 한국어·영어, 대소문자 구분 없이 찾는다", () => {
  expect(searchItems(items, "메리", label).map((item) => item.slug)).toEqual(["meridian"]);
  expect(searchItems(items, "NEBULA", label).map((item) => item.slug)).toEqual(["nebula"]);
});

test("카테고리 이름으로도 찾는다", () => {
  expect(searchItems(items, "선글라스", label).map((item) => item.slug)).toEqual([
    "orbit-01",
    "nebula",
  ]);
});

test("결과는 최대 6개다", () => {
  const many = Array.from({ length: 10 }, (_, index) => ({
    slug: `s-${index}`,
    category: "suits" as const,
    name: { ko: `슈트 ${index}`, en: `Suit ${index}` },
  }));
  expect(searchItems(many, "슈트", label)).toHaveLength(6);
});
