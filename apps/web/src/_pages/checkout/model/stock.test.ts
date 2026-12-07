/**
 * 재고 확인 테스트
 */
import { expect, test } from "bun:test";
import { shortOfStock, stockFinder } from "./stock";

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

test("관리자가 고친 재고가 있으면 그 값으로 확인한다", () => {
  // orbit-01-black의 코드 재고는 12개. 관리자가 2개로 줄였으면 3개 주문은 모자란다.
  const lines = [{ slug: "orbit-01-black", quantity: 3 }];
  expect(shortOfStock(lines, stockFinder({}))).toEqual([]);
  expect(shortOfStock(lines, stockFinder({ "orbit-01-black": 2 }))).toEqual(["orbit-01-black"]);
});
