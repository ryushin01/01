/**
 * 상품 이름·정가 입력 확인 테스트: 빈 이름, 음수·숫자가 아닌 가격은 어느 칸이 틀렸는지와 함께 거절한다.
 */
import { expect, test } from "bun:test";
import { MAX_NAME, MAX_PRICE, type ProductField, parseProductInput } from "./product-input";

const slug = "orbit-01-black";

test("올바른 값은 앞뒤 공백을 떼고 숫자로 바꿔 받는다", () => {
  expect(parseProductInput(slug, "  새 이름 ", " 129000 ")).toEqual({
    ok: true,
    slug,
    name: "새 이름",
    price: 129000,
  });
});

const wrong: Array<[string, string, ProductField[]]> = [
  ["", "1000", ["name"]],
  ["   ", "1000", ["name"]],
  ["가".repeat(MAX_NAME + 1), "1000", ["name"]],
  ["이름", "-1", ["price"]],
  ["이름", "0", ["price"]],
  ["이름", "1.5", ["price"]],
  ["이름", "1e3", ["price"]],
  ["이름", "십만 원", ["price"]],
  ["이름", "", ["price"]],
  ["이름", String(MAX_PRICE + 1), ["price"]],
  ["", "-1", ["name", "price"]],
];
test.each(wrong)("이름 %p, 정가 %p는 거절한다", (name, price, errors) => {
  expect(parseProductInput(slug, name, price)).toEqual({ ok: false, errors });
});

test("모양이 틀린 slug와 글자가 아닌 값은 거절한다", () => {
  expect(parseProductInput("../x", "이름", "1000").ok).toBe(false);
  expect(parseProductInput(slug, { a: 1 }, null)).toEqual({ ok: false, errors: ["name", "price"] });
  expect(parseProductInput(slug, "이름", Number.NaN).ok).toBe(false);
});
