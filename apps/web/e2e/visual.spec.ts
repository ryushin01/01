import { expect, type Page, test } from "@playwright/test";

/**
 * 시각 회귀: 주요 화면을 기준 이미지와 비교한다(데스크톱·모바일 프로젝트).
 * - 기준 이미지는 Linux CI(ubuntu-latest)에서 만든 것이라 Linux에서만 돈다(playwright.config.ts).
 * - 흔들림을 없애려고: 동작 줄이기, CSS 애니메이션 멈춤, WebGL 캔버스 가림, 글꼴 로드 대기, 시간·날짜 가림.
 * - 데모 관리 화면은 시드가 "지난 30일" 기준이라 날마다 바뀌므로 넣지 않는다.
 */
const SCREENS = [
  { name: "home", path: "/" },
  { name: "shop", path: "/shop" },
  { name: "category-suits", path: "/shop/category/suits" },
  { name: "product-suit", path: "/shop/products/meridian-navy-suit" },
  { name: "cart-empty", path: "/cart" },
  { name: "event", path: "/event" },
  { name: "event-rings", path: "/event/rings" },
  { name: "consult", path: "/consult" },
  { name: "recommend", path: "/recommend" },
  { name: "login", path: "/login" },
  { name: "not-found", path: "/no-such-page" },
] as const;

test.use({ reducedMotion: "reduce" });

async function settle(page: Page) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.evaluate(() =>
    Promise.all(
      Array.from(document.images)
        // 화면 밖의 지연 로딩 그림(메인의 카드·장식)은 기다리지 않는다.
        .filter((image) => !image.complete && image.loading !== "lazy")
        .map(
          (image) => new Promise((done) => image.addEventListener("load", done, { once: true })),
        ),
    ).then(() => undefined),
  );
}

for (const screen of SCREENS) {
  test(`화면: ${screen.name}`, async ({ page }) => {
    await page.goto(screen.path);
    await expect(page.locator("main").first()).toBeVisible();
    if (screen.name === "consult") {
      await expect(page.getByRole("log", { name: "대화 내용" })).toContainText(
        "이런 상품은 어떠세요?",
      );
    }
    await settle(page);
    await expect(page).toHaveScreenshot(`${screen.name}.png`, {
      fullPage: false,
      animations: "disabled",
      caret: "hide",
      // 3D 캔버스와 지금 시각(쇼핑몰 히어로)은 매번 달라 가린다.
      mask: [page.locator("canvas"), page.getByText(/지금 서울은/)],
      maxDiffPixelRatio: 0.01,
    });
  });
}
