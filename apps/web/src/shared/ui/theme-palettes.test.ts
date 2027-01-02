/**
 * 화면별 테마 테스트: 경로마다 맞는 테마를 고르는지, 테마끼리 색이 실제로 다른지.
 */
import { describe, expect, test } from "bun:test";
import { THEME_PALETTES, themeForPath } from "./theme-palettes";

describe("themeForPath", () => {
  test("인트로·이벤트·쇼핑몰이 서로 다른 테마를 쓴다", () => {
    expect(themeForPath("/")).toBe("intro");
    expect(themeForPath("/event")).toBe("event");
    expect(themeForPath("/event/rings")).toBe("event");
    expect(themeForPath("/admin/orders")).toBe("admin");
    expect(themeForPath("/shop")).toBe("shop");
    expect(themeForPath("/cart")).toBe("shop");
  });

  test("이름이 event로 시작하는 다른 경로는 이벤트 테마가 아니다", () => {
    expect(themeForPath("/events-old")).toBe("shop");
  });
});

describe("THEME_PALETTES", () => {
  test("이벤트와 인트로의 강조색·바탕이 서로 다르다", () => {
    expect(THEME_PALETTES.event.dark["accent.solid"]).not.toBe(
      THEME_PALETTES.intro.dark["accent.solid"],
    );
    expect(THEME_PALETTES.event.dark.bg).not.toBe(THEME_PALETTES.intro.dark.bg);
  });
});
