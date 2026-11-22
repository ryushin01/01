"use server";

import { headers } from "next/headers";
import { getAuth } from "@/shared/auth/index.server";
import { DEMO_ACCOUNTS, isDemo } from "@/shared/config";

/** 데모 계정으로 로그인한다. 데모 모드가 아니면 아무것도 하지 않는다. */
export async function demoSignIn(role: "customer" | "admin"): Promise<{ ok: boolean }> {
  if (!isDemo) return { ok: false };
  const account = DEMO_ACCOUNTS[role];
  const auth = await getAuth();
  try {
    await auth.api.signInEmail({
      body: { email: account.email, password: account.password },
      headers: await headers(),
    });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
