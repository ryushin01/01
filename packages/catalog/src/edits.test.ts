/**
 * 관리자가 고친 이름·정가를 상품 목록에 얹는 규칙 테스트
 */
import { expect, test } from "bun:test";
import { applyEdit, discountedIn, editedCatalog, findProduct, PRODUCTS, productsIn } from "./index";

const slug = "orbit-01-black";
const edits = { [slug]: { name: "새 이름", price: 123000 } };

test("고친 상품만 이름과 정가가 바뀌고, 코드의 목록은 그대로다", () => {
  const before = structuredClone(findProduct(slug));
  const catalog = editedCatalog(edits);
  const product = findProduct(slug, catalog);
  expect(product?.name.ko).toBe("새 이름");
  expect(product?.name.en).toBe(before?.name.en ?? "");
  expect(product?.price).toBe(123000);
  expect(findProduct(slug)?.name.ko).toBe(before?.name.ko ?? "");
  expect(catalog.filter((item, index) => item !== PRODUCTS[index])).toHaveLength(1);
  expect(productsIn("sunglasses", catalog).some((item) => item === product)).toBe(true);
  expect(discountedIn("sunglasses", catalog).length).toBe(discountedIn("sunglasses").length);
});

test("고친 것이 없으면 원래 상품을 그대로 쓴다", () => {
  const product = PRODUCTS[0];
  if (!product) throw new Error("상품이 없습니다");
  expect(applyEdit(product, {})).toBe(product);
  expect(editedCatalog({})).toBe(PRODUCTS);
});
