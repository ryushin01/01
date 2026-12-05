import { DEMO_ACCOUNTS } from "@/shared/config";
import { demoActions, readDemoDb } from "@/shared/demo";

/** 정적 데모용 데모 계정 입장(빌드가 demo-sign-in.ts 대신 고른다). 브라우저 데모 세션에만 남는다. */
export async function demoSignIn(role: "customer" | "admin"): Promise<{ ok: boolean }> {
  const user = readDemoDb().users.find((row) => row.email === DEMO_ACCOUNTS[role].email);
  if (!user) return { ok: false };
  demoActions.signIn(user.id);
  return { ok: true };
}
