/**
 * 공개 데모용 인트로 지역 고르기(빌드가 update-region.ts 대신 고른다). 브라우저 데모 DB에 저장한다.
 */
import { INTRO_REGIONS } from "@/shared/config";
import { demoActions, demoSessionUser } from "@/shared/demo";

export async function updateRegion(id: unknown): Promise<{ ok: boolean }> {
  if (demoSessionUser()?.role !== "admin") return { ok: false };
  const region = INTRO_REGIONS.find((item) => item.id === id);
  if (!region) return { ok: false };
  demoActions.setRegion(region.id);
  return { ok: true };
}
