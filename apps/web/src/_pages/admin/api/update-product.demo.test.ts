/**
 * 공개 데모의 상품 이름·정가 고치기 테스트: 관리자만 저장하고, 끝난 주문은 바뀌지 않는다.
 */
import { beforeEach, expect, test } from "bun:test";
import { demoActions, readDemoDb } from "@/shared/demo";
import { updateProduct } from "./update-product.demo";

const slug = "orbit-01-black";

beforeEach(() => {
  window.localStorage.clear();
  demoActions.reset();
});

test("관리자만 고칠 수 있고, 잘못된 값과 없는 상품은 저장하지 않는다", async () => {
  expect(await updateProduct(slug, "새 이름", "1000")).toEqual({ ok: false });
  demoActions.signIn("demo-customer");
  expect(await updateProduct(slug, "새 이름", "1000")).toEqual({ ok: false });
  demoActions.signIn("demo-admin");
  expect(await updateProduct(slug, "", "1000")).toEqual({ ok: false });
  expect(await updateProduct(slug, "새 이름", "-1")).toEqual({ ok: false });
  expect(await updateProduct("no-such-product", "새 이름", "1000")).toEqual({ ok: false });
  expect(readDemoDb().edits).toEqual({});
  expect(await updateProduct(slug, "새 이름", "1000")).toEqual({ ok: true });
  expect(readDemoDb().edits[slug]).toEqual({ name: "새 이름", price: 1000 });
});

test("이미 끝난 주문의 상품 이름과 금액은 편집 뒤에도 그대로다", async () => {
  demoActions.signIn("demo-admin");
  const before = structuredClone(readDemoDb().orders);
  const sold = before.flatMap((order) => order.items)[0];
  if (!sold) throw new Error("시드 주문이 없습니다");
  expect(await updateProduct(sold.productSlug, "완전히 다른 이름", "777")).toEqual({ ok: true });
  expect(readDemoDb().orders).toEqual(before);
});
