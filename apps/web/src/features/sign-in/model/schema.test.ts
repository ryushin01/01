import { expect, test } from "bun:test";
import { loginSchema, safeNext, signupSchema } from "./schema";

test("다른 사이트로 보내는 next는 막는다", () => {
  expect(safeNext("/orders")).toBe("/orders");
  expect(safeNext("//evil.example")).toBe("/shop");
  expect(safeNext("https://evil.example")).toBe("/shop");
  expect(safeNext(null, "/")).toBe("/");
});

test("로그인·가입 검증", () => {
  expect(loginSchema.safeParse({ email: "a@b.co", password: "12345678" }).success).toBe(true);
  expect(
    loginSchema.safeParse({ email: "nope", password: "1" }).error?.issues.map((i) => i.message),
  ).toEqual(["email", "password"]);
  expect(
    signupSchema.safeParse({ email: "a@b.co", password: "12345678", name: "김" }).success,
  ).toBe(false);
});
