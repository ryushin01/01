/**
 * 주문 상세 주소 읽기 테스트(정적 데모는 주문 번호를 브라우저 주소에서 읽는다).
 */
import { expect, test } from "bun:test";
import { readOrderLocation } from "./location";

test("정적 데모 주문 상세는 브라우저 주소에서 주문 번호와 결제 완료 여부를 읽는다", () => {
  expect(readOrderLocation("/orders/ord-261206-abcd1234", "?paid=1")).toEqual({
    id: "ord-261206-abcd1234",
    paid: true,
  });
  expect(readOrderLocation("/en/orders/ord-0001/", "")).toEqual({ id: "ord-0001", paid: false });
});
