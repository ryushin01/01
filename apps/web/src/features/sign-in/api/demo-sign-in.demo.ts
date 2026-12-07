/**
 * 정적 데모용 데모 계정 입장(빌드가 demo-sign-in.ts 대신 고른다).
 * 시드에 들어 있는 데모 손님·데모 관리자를 찾아 브라우저 데모 세션에 적는다. 서버로는 아무것도 보내지 않는다.
 */
import { DEMO_ACCOUNTS } from "@/shared/config";
import { demoActions, readDemoDb } from "@/shared/demo";

export async function demoSignIn(role: "customer" | "admin"): Promise<{ ok: boolean }> {
  const user = readDemoDb().users.find((row) => row.email === DEMO_ACCOUNTS[role].email);
  if (!user) return { ok: false };
  demoActions.signIn(user.id);
  return { ok: true };
}
