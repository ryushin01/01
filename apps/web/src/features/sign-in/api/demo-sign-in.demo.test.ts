/**
 * 데모 입장 테스트: "손님으로/관리자로 둘러보기"가 브라우저 데모 세션에 로그인하는지.
 */
import { beforeEach, expect, test } from "bun:test";
import { demoActions, demoSessionUser } from "@/shared/demo";
import { demoSignIn } from "./demo-sign-in.demo";

beforeEach(() => {
  window.localStorage.clear();
  demoActions.reset();
});

test("데모 입장 버튼은 브라우저 데모 세션에 데모 손님·관리자로 로그인한다", async () => {
  expect(await demoSignIn("customer")).toEqual({ ok: true });
  expect(demoSessionUser()?.role).toBe("customer");
  expect(await demoSignIn("admin")).toEqual({ ok: true });
  expect(demoSessionUser()?.role).toBe("admin");
});
