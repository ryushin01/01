import { expect, test } from "bun:test";
import { baseUrlFrom, trustedOriginsFrom } from "./origins";

test("BETTER_AUTH_URL이 있으면 그 주소가 기준이고, Vercel 주소도 모두 믿는다", () => {
  const env = {
    BETTER_AUTH_URL: "https://01-ryushin01.vercel.app/",
    VERCEL_PROJECT_PRODUCTION_URL: "01-shop.vercel.app",
    VERCEL_URL: "01-shop-abc123.vercel.app",
  };
  expect(baseUrlFrom(env)).toBe("https://01-ryushin01.vercel.app");
  expect(trustedOriginsFrom(env)).toEqual([
    "https://01-ryushin01.vercel.app",
    "https://01-shop.vercel.app",
    "https://01-shop-abc123.vercel.app",
  ]);
});

test("환경 변수가 없으면 localhost", () => {
  expect(trustedOriginsFrom({}, "3917")).toEqual(["http://localhost:3917"]);
});
