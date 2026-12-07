/**
 * 시각 회귀 E2E: 주요 화면을 찍어 기준 이미지(e2e/__screenshots__)와 픽셀 단위로 비교한다. 디자인이 의도치 않게 바뀌면 여기서 걸린다.
 * - 기준 이미지는 Linux CI(ubuntu-latest)에서 만든 것이라 Linux에서만 돈다(글꼴 렌더링이 운영체제마다 다르다).
 * - 흔들림을 없애려고: 동작 줄이기, CSS 애니메이션 멈춤, 3D 캔버스 가림, 글꼴 로드 대기, 시각 가림.
 * - 데모 관리 화면은 시드가 "지난 30일" 기준이라 날마다 바뀌므로 넣지 않는다.
 */
import { expect, type Page, test } from "@playwright/test";

// 찍을 화면 목록(이름이 기준 이미지 파일 이름이 된다)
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

/**
 * 글꼴과 (지연 로딩이 아닌) 그림이 모두 뜰 때까지 기다린다. 덜 뜬 상태로 찍으면 매번 다른 그림이 나온다.
 */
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
