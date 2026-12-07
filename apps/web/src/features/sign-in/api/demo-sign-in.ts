"use server";

/**
 * 데모 계정으로 로그인하는 Server Action(서버 모드에서 데모를 켰을 때).
 * 데모 모드가 아니면 아무것도 하지 않고 ok: false를 돌려준다. 정적 데모 빌드는 demo-sign-in.demo.ts를 고른다.
 */
import { headers } from "next/headers";
import { getAuth } from "@/shared/auth/index.server";
import { DEMO_ACCOUNTS, isDemo } from "@/shared/config";

export async function demoSignIn(role: "customer" | "admin"): Promise<{ ok: boolean }> {
  if (!isDemo) return { ok: false };
  const account = DEMO_ACCOUNTS[role];
  const auth = await getAuth();
  try {
    // Better Auth의 서버 API로 로그인한다. headers를 넘겨야 응답에 세션 쿠키가 실린다.
    await auth.api.signInEmail({
      body: { email: account.email, password: account.password },
      headers: await headers(),
    });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
