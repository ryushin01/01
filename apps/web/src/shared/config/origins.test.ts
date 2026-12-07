/**
 * 사이트 기준 주소와 로그인 허용 출처를 환경 변수에서 정하는 규칙의 테스트.
 */
import { expect, test } from "bun:test";
import { baseUrlFrom, trustedOriginsFrom } from "./origins";

test("BETTER_AUTH_URL이 있으면 그 주소가 기준이고, (서버 모드를 Vercel에 올렸으면) Vercel 주소도 모두 믿는다", () => {
  const env = {
    BETTER_AUTH_URL: "https://01-shop-ryushin01.pages.dev/",
    VERCEL_PROJECT_PRODUCTION_URL: "01-shop.vercel.app",
    VERCEL_URL: "01-shop-abc123.vercel.app",
  };
  expect(baseUrlFrom(env)).toBe("https://01-shop-ryushin01.pages.dev");
  expect(trustedOriginsFrom(env)).toEqual([
    "https://01-shop-ryushin01.pages.dev",
    "https://01-shop.vercel.app",
    "https://01-shop-abc123.vercel.app",
  ]);
});

test("환경 변수가 없으면 localhost", () => {
  expect(trustedOriginsFrom({}, "3917")).toEqual(["http://localhost:3917"]);
});
