/**
 * 재고 확인 테스트
 */
import { expect, test } from "bun:test";
import { shortOfStock } from "./stock";

test("재고보다 많이 담은 상품을 찾아낸다(같은 상품의 여러 줄은 합친다)", () => {
  // 가짜 상품 목록: a는 3개, b는 1개 남았고 c는 없는 상품
  const find = (slug: string) => ({ a: { stock: 3 }, b: { stock: 1 } })[slug];
  expect(shortOfStock([{ slug: "a", quantity: 3 }], find)).toEqual([]);
  expect(
    shortOfStock(
      [
        { slug: "a", quantity: 2 },
        { slug: "b", quantity: 2 },
        { slug: "a", quantity: 2 },
        { slug: "c", quantity: 9 },
      ],
      find,
    ),
  ).toEqual(["a", "b"]);
});
