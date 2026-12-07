/**
 * 손님 주문 변경 규칙 테스트
 */
import { expect, test } from "bun:test";
import { allowedChange, parseChange } from "./change";

test("보내기 전에는 취소, 받은 뒤에는 교환·반품, 그 밖에는 아무것도 못 한다", () => {
  expect(allowedChange("paid")).toBe("cancel");
  expect(allowedChange("preparing")).toBe("cancel");
  expect(allowedChange("shipped")).toBeNull();
  expect(allowedChange("delivered")).toBe("return");
  expect(allowedChange("returning")).toBeNull();
  expect(allowedChange("cancelled")).toBeNull();
});

test("요청 값은 cancel·return만 받는다", () => {
  expect(parseChange("cancel")).toBe("cancel");
  expect(parseChange("return")).toBe("return");
  expect(parseChange("refund-all")).toBeNull();
  expect(parseChange(1)).toBeNull();
});
