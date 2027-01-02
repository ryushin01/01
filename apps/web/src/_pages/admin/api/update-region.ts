"use server";

/**
 * 인트로에서 내려갈 지역 고르기(서버 모드). 공개 데모는 같은 이름의 update-region.demo.ts를 쓴다.
 */
import { revalidatePath } from "next/cache";
import { currentUser } from "@/shared/auth/index.server";
import { INTRO_REGIONS } from "@/shared/config";
import { INTRO_REGION_KEY, writeSetting } from "@/shared/db";

export async function updateRegion(id: unknown): Promise<{ ok: boolean }> {
  const user = await currentUser();
  if (user?.role !== "admin") return { ok: false };
  const region = INTRO_REGIONS.find((item) => item.id === id);
  if (!region) return { ok: false };
  await writeSetting(INTRO_REGION_KEY, region.id);
  revalidatePath("/");
  revalidatePath("/admin/region");
  return { ok: true };
}
