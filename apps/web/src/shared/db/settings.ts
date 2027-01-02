import "server-only";
/**
 * 관리자가 고른 사이트 설정(이름 → 값). 고른 적 없는 설정은 줄이 없다.
 */
import { eq } from "drizzle-orm";
import { getDb, schema } from "./client";

/** 인트로에서 내려갈 지역의 설정 이름 */
export const INTRO_REGION_KEY = "intro-region";

export async function readSetting(key: string): Promise<string | null> {
  const db = await getDb();
  const [row] = await db
    .select({ value: schema.siteSettings.value })
    .from(schema.siteSettings)
    .where(eq(schema.siteSettings.key, key));
  return row?.value ?? null;
}

export async function writeSetting(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db
    .insert(schema.siteSettings)
    .values({ key, value })
    .onConflictDoUpdate({
      target: schema.siteSettings.key,
      set: { value, updatedAt: new Date() },
    });
}
