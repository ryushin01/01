/**
 * 정적 데모용 로그인 클라이언트 테스트: 데모 계정 로그인, 오류 코드, 가입, 비밀번호가 해시로만 남는지.
 */
import { beforeEach, describe, expect, test } from "bun:test";
import { DEMO_ACCOUNTS } from "../config/env";
import { demoActions, demoSessionUser, readDemoDb } from "../demo";
import { authClient, hashDemoPassword } from "./client.demo";

beforeEach(() => {
  window.localStorage.clear();
  demoActions.reset();
});

describe("정적 데모 authClient(브라우저 데모 세션)", () => {
  test("데모 계정은 공개 비밀번호로 들어가고, 틀리면 Better Auth와 같은 오류 코드", async () => {
    const wrong = await authClient.signIn.email({
      email: DEMO_ACCOUNTS.customer.email,
      password: "wrong-password",
    });
    expect(wrong.error?.code).toBe("INVALID_EMAIL_OR_PASSWORD");
    expect(demoSessionUser()).toBeNull();
    const ok = await authClient.signIn.email({
      email: DEMO_ACCOUNTS.customer.email,
      password: DEMO_ACCOUNTS.customer.password,
    });
    expect(ok.error).toBeNull();
    expect(demoSessionUser()?.id).toBe("demo-customer");
  });

  test("없는 이메일은 같은 오류(계정이 있는지 드러내지 않음)", async () => {
    const result = await authClient.signIn.email({ email: "no@example.com", password: "x" });
    expect(result.error?.code).toBe("INVALID_EMAIL_OR_PASSWORD");
  });

  test("가입하면 손님 권한으로 로그인되고, 비밀번호는 원문이 아닌 해시로만 남는다", async () => {
    const result = await authClient.signUp.email({
      email: " New@Example.com ",
      password: "guest-pass-1",
      name: " 새 손님 ",
    });
    expect(result.error).toBeNull();
    const user = demoSessionUser();
    expect(user).toMatchObject({ email: "new@example.com", name: "새 손님", role: "customer" });
    expect(user?.passwordHash).toBe(await hashDemoPassword("guest-pass-1"));
    expect(window.localStorage.getItem("01-demo-db")).not.toContain("guest-pass-1");

    await authClient.signOut();
    expect(demoSessionUser()).toBeNull();
    const again = await authClient.signIn.email({
      email: "new@example.com",
      password: "guest-pass-1",
    });
    expect(again.error).toBeNull();
  });

  test("이미 있는 이메일로 가입하면 USER_ALREADY_EXISTS", async () => {
    const result = await authClient.signUp.email({
      email: DEMO_ACCOUNTS.admin.email,
      password: "whatever-1",
      name: "흉내",
    });
    expect(result.error?.code).toBe("USER_ALREADY_EXISTS");
    expect(
      readDemoDb().users.filter((row) => row.email === DEMO_ACCOUNTS.admin.email),
    ).toHaveLength(1);
  });
});
