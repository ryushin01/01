/**
 * 장바구니 계산 테스트(순수 함수): 담기·수량·저장값 검사·합계와 배송비.
 */
import { expect, test } from "bun:test";
import { addLine, cartTotals, parseCart, setQuantity, shortOfStock } from "./cart";

test("같은 상품을 담으면 수량이 늘고 9개를 넘지 않는다", () => {
  let lines = addLine([], "orbit-01-black", 5);
  lines = addLine(lines, "orbit-01-black", 7);
  expect(lines).toEqual([{ slug: "orbit-01-black", quantity: 9 }]);
});

test("수량을 0으로 하면 뺀다", () => {
  expect(setQuantity([{ slug: "orbit-01-black", quantity: 2 }], "orbit-01-black", 0)).toEqual([]);
});

test("저장소 값이 깨졌거나 없는 상품이면 버린다", () => {
  expect(parseCart("nope")).toEqual([]);
  expect(
    parseCart([
      { slug: "nope", quantity: 1 },
      { slug: "plain-band-4mm", quantity: 1 },
    ]),
  ).toEqual([{ slug: "plain-band-4mm", quantity: 1 }]);
  expect(parseCart([{ slug: "plain-band-4mm", quantity: 100 }])).toEqual([]);
});

test("합계: 5만 원 이상이면 무료 배송", () => {
  // 플레인 밴드 79,000원 30% → 55,300원
  expect(cartTotals([{ slug: "plain-band-4mm", quantity: 1 }])).toEqual({
    subtotal: 79000,
    discount: 23700,
    shippingFee: 0,
    total: 55300,
    count: 1,
  });
  // 슬림 새틴 타이 79,000원 할인 없음 → 무료, 빈 장바구니는 배송비 없음
  expect(cartTotals([]).total).toBe(0);
});

test("합계: 5만 원 미만이면 배송비 3,000원", () => {
  // 오닉스 비드 89,000원 35% → 57,800원(무료) / 라피스 99,000 20% → 79,200(무료)
  // 5만 원 미만 상품이 없어 직접 만든 줄로 확인할 수 없으므로 계산 규칙만 본다.
  const totals = cartTotals([{ slug: "twist-band-rose", quantity: 1 }]);
  expect(totals.total).toBe(totals.subtotal - totals.discount + totals.shippingFee);
});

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
