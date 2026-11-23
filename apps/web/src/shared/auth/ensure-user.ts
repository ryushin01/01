import type { Database } from "../db";
import { user } from "../db/schema";

export interface EnsureUserInput {
  id: string;
  name: string;
  email: string;
  role: "customer" | "admin";
}

/**
 * 데모(메모리 DB)는 서버 인스턴스마다 DB가 따로라, 다른 인스턴스에서 가입한 사용자는 이 DB에 행이 없다.
 * 주문·결제가 사용자 행을 참조하므로 쿠키로 알게 된 사용자를 이 DB에도 채워 둔다.
 */
export async function ensureUserRow(db: Database, input: EnsureUserInput): Promise<void> {
  await db
    .insert(user)
    .values({
      id: input.id,
      name: input.name,
      email: input.email,
      role: input.role,
      emailVerified: true,
    })
    .onConflictDoNothing();
}
