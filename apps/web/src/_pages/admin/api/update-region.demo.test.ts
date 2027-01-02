/**
 * 공개 데모의 인트로 지역 고르기 테스트: 관리자만, 있는 지역만 저장된다.
 */
import { beforeEach, expect, test } from "bun:test";
import { introRegion } from "@/shared/config";
import { demoActions, readDemoDb } from "@/shared/demo";
import { updateRegion } from "./update-region.demo";

beforeEach(() => {
  window.localStorage.clear();
  demoActions.reset();
});

test("관리자가 고른 있는 지역만 저장된다", async () => {
  expect(await updateRegion("gwanghwamun")).toEqual({ ok: false });
  demoActions.signIn("demo-admin");
  expect(await updateRegion("atlantis")).toEqual({ ok: false });
  expect(readDemoDb().region).toBeUndefined();
  expect(await updateRegion("gwanghwamun")).toEqual({ ok: true });
  expect(readDemoDb().region).toBe("gwanghwamun");
});

test("고른 적 없거나 사라진 지역이면 첫 지역으로 내려간다", () => {
  expect(introRegion(undefined).id).toBe("gwanghwamun");
  expect(introRegion("atlantis").id).toBe("gwanghwamun");
});
