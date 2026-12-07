/**
 * 장바구니 스토어 테스트: 상태 반영, localStorage 저장, 다른 탭과 맞추기.
 */
import { beforeEach, expect, test } from "bun:test";
import { cartTotals } from "./cart";
import { CART_STORAGE_KEY, cartActions, cartState, startCartSync } from "./store";

// 테스트마다 저장소와 스토어를 비운다.
beforeEach(() => {
  window.localStorage.clear();
  cartActions.clear();
});

test("담기·수량 바꾸기·비우기가 상태에 반영된다", () => {
  cartActions.add("plain-band-4mm");
  cartActions.add("plain-band-4mm", 2);
  expect(cartState.lines).toEqual([{ slug: "plain-band-4mm", quantity: 3 }]);
  cartActions.set("plain-band-4mm", 1);
  expect(cartTotals(cartState.lines).count).toBe(1);
  cartActions.set("plain-band-4mm", 0);
  expect(cartState.lines).toEqual([]);
});

test("변경은 같은 키·같은 형식으로 localStorage에 저장된다", () => {
  cartActions.add("plain-band-4mm", 2);
  expect(JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) ?? "null")).toEqual([
    { slug: "plain-band-4mm", quantity: 2 },
  ]);
});

test("다른 탭의 저장 이벤트가 오면 저장값을 다시 읽는다", () => {
  startCartSync();
  window.localStorage.setItem(
    CART_STORAGE_KEY,
    JSON.stringify([{ slug: "plain-band-4mm", quantity: 4 }]),
  );
  window.dispatchEvent(new StorageEvent("storage", { key: CART_STORAGE_KEY }));
  expect(cartState.lines).toEqual([{ slug: "plain-band-4mm", quantity: 4 }]);
});
