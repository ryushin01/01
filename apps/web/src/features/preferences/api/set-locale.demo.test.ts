/**
 * 정적 데모의 언어 바꾸기 테스트: 같은 화면의 다른 언어판 주소(/shop ↔ /en/shop)를 만드는지.
 */
import { expect, test } from "bun:test";
import { localePath } from "./set-locale.demo";

test("정적 데모의 언어 바꾸기는 같은 화면의 다른 언어판 주소로 간다", () => {
  expect(localePath("/", "en")).toBe("/en");
  expect(localePath("/shop/category/ties", "en")).toBe("/en/shop/category/ties");
  expect(localePath("/en/shop", "ko")).toBe("/shop");
  expect(localePath("/en", "ko")).toBe("/");
  expect(localePath("/en/shop", "en")).toBe("/en/shop");
  // /en으로 시작하지만 영어판이 아닌 주소는 그대로 둔다.
  expect(localePath("/event", "ko")).toBe("/event");
});
