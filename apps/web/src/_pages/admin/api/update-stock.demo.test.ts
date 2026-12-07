/**
 * 공개 데모의 재고 고치기 테스트: 관리자만, 올바른 값만 저장된다.
 */
import { beforeEach, expect, test } from "bun:test";
import { demoActions, readDemoDb } from "@/shared/demo";
import { parseStockInput } from "../model/stock-input";
import { updateStock } from "./update-stock.demo";

beforeEach(() => {
  window.localStorage.clear();
  demoActions.reset();
});

test("입력은 있는 모양의 slug와 0~9999 정수만 받는다", () => {
  expect(parseStockInput("orbit-01-black", "5")).toEqual({ slug: "orbit-01-black", stock: 5 });
  expect(parseStockInput("orbit-01-black", 0)).toEqual({ slug: "orbit-01-black", stock: 0 });
  expect(parseStockInput("orbit-01-black", "-1")).toBeNull();
  expect(parseStockInput("orbit-01-black", "1.5")).toBeNull();
  expect(parseStockInput("orbit-01-black", "")).toBeNull();
  expect(parseStockInput("../x", 1)).toBeNull();
});

test("관리자만 고칠 수 있고, 없는 상품은 거절한다", async () => {
  expect(await updateStock("orbit-01-black", 3)).toEqual({ ok: false });
  demoActions.signIn("demo-customer");
  expect(await updateStock("orbit-01-black", 3)).toEqual({ ok: false });
  demoActions.signIn("demo-admin");
  expect(await updateStock("no-such-product", 3)).toEqual({ ok: false });
  expect(await updateStock("orbit-01-black", 3)).toEqual({ ok: true });
  expect(readDemoDb().stock["orbit-01-black"]).toBe(3);
});
