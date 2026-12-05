"use client";

import { DEMO_ACCOUNTS } from "../config/env";
import { demoActions, demoSessionUser, readDemoDb } from "../demo";

/**
 * 정적 데모용 authClient(빌드가 client.ts 대신 고른다, next.config.ts의 .demo 확장자).
 * Better Auth 클라이언트 중 화면이 쓰는 signIn.email·signUp.email·signOut만 같은 결과 모양으로 흉내 내며,
 * 계정·세션은 이 브라우저의 데모 DB에만 남는다(서버로 아무것도 보내지 않는다).
 */
type AuthResult = { data: { userId: string } | null; error: { code: string } | null };

const DEMO_PASSWORDS = new Map<string, string>(
  Object.values(DEMO_ACCOUNTS).map((account) => [account.email, account.password]),
);

/** 비밀번호는 원문 대신 SHA-256(hex)으로만 둔다. */
export async function hashDemoPassword(password: string): Promise<string> {
  const bytes = new TextEncoder().encode(`01-demo:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

const fail = (code: string): AuthResult => ({ data: null, error: { code } });

export const authClient = {
  signIn: {
    async email({ email, password }: { email: string; password: string }): Promise<AuthResult> {
      const user = readDemoDb().users.find((row) => row.email === email.trim().toLowerCase());
      if (!user) return fail("INVALID_EMAIL_OR_PASSWORD");
      const matches = user.passwordHash
        ? (await hashDemoPassword(password)) === user.passwordHash
        : DEMO_PASSWORDS.get(user.email) === password;
      if (!matches) return fail("INVALID_EMAIL_OR_PASSWORD");
      demoActions.signIn(user.id);
      return { data: { userId: user.id }, error: null };
    },
  },
  signUp: {
    async email({
      email,
      password,
      name,
    }: {
      email: string;
      password: string;
      name: string;
    }): Promise<AuthResult> {
      const normalized = email.trim().toLowerCase();
      if (readDemoDb().users.some((row) => row.email === normalized)) {
        return fail("USER_ALREADY_EXISTS");
      }
      const id = `user-${crypto.randomUUID().slice(0, 12)}`;
      demoActions.addUser({
        id,
        name: name.trim(),
        email: normalized,
        role: "customer",
        passwordHash: await hashDemoPassword(password),
      });
      demoActions.signIn(id);
      return { data: { userId: id }, error: null };
    },
  },
  async signOut(): Promise<AuthResult> {
    const user = demoSessionUser();
    demoActions.signIn(null);
    return { data: user ? { userId: user.id } : null, error: null };
  },
};
