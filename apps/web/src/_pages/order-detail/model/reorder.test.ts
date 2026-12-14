/**
 * 다시 담기 규칙 테스트: 지워진 상품·품절은 빼고, 수량은 재고와 최대 수량 안으로 줄인다.
 */
import { expect, test } from "bun:test";
import { PRODUCTS } from "@/entities/product";
import { planReorder } from "./reorder";

const [first, second] = PRODUCTS;
if (!first || !second) throw new Error("상품이 둘 이상 있어야 한다");

test("지금도 파는 품목은 주문한 수량대로 담는다", () => {
  const plan = planReorder(
    [
      { productSlug: first.slug, quantity: 2 },
      { productSlug: second.slug, quantity: 1 },
    ],
    () => 50,
  );
  expect(plan).toEqual({
    lines: [
      { slug: first.slug, quantity: 2 },
      { slug: second.slug, quantity: 1 },
    ],
    skipped: 0,
  });
});

test("지워진 상품과 품절 상품은 빼고 몇 개를 뺐는지 알린다", () => {
  const plan = planReorder(
    [
      { productSlug: "no-such-product", quantity: 1 },
      { productSlug: first.slug, quantity: 1 },
      { productSlug: second.slug, quantity: 1 },
    ],
    (slug) => (slug === first.slug ? 0 : 5),
  );
  expect(plan).toEqual({ lines: [{ slug: second.slug, quantity: 1 }], skipped: 2 });
});

test("수량은 재고와 한 상품 최대 수량(9)을 넘지 않는다", () => {
  expect(planReorder([{ productSlug: first.slug, quantity: 5 }], () => 3).lines).toEqual([
    { slug: first.slug, quantity: 3 },
  ]);
  expect(planReorder([{ productSlug: first.slug, quantity: 30 }], () => 100).lines).toEqual([
    { slug: first.slug, quantity: 9 },
  ]);
});
