import { expect, test } from "@playwright/test";
import { demoLogin, expectNoAxeViolations, skipIntro } from "./helpers";

const PUBLIC_PAGES = [
  "/",
  "/shop",
  "/shop/category/rings",
  "/shop/products/meridian-navy-suit",
  "/cart",
  "/event",
  "/event/sunglasses",
  "/consult",
  "/recommend",
  "/login",
  "/signup",
];

for (const path of PUBLIC_PAGES) {
  test(`axe: ${path}`, async ({ page }) => {
    await page.goto(path);
    if (path === "/") await page.getByRole("button", { name: "연출 건너뛰기" }).click();
    await expect(page.locator("main").first()).toBeVisible();
    await expectNoAxeViolations(page, { ignoreContrast: path === "/event" });
  });
}

test("axe: 로그인 뒤 화면(결제·주문·관리)", async ({ page }) => {
  await demoLogin(page, "admin");
  for (const path of ["/admin", "/admin/orders", "/admin/products", "/checkout", "/orders"]) {
    await page.goto(path);
    await expectNoAxeViolations(page);
  }
});

test("axe: 밝은 화면에서도 대비가 맞다", async ({ page }) => {
  await page.goto("/shop/category/ties");
  await page.getByRole("button", { name: "밝은 화면으로" }).click();
  await expect(page.locator("html")).toHaveClass(/light/);
  await expectNoAxeViolations(page);
});

test("키보드: 본문 바로가기와 초점 표시", async ({ page }) => {
  await page.goto("/shop");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "본문 바로가기" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#main")).toBeFocused();
});

test("동작 줄이기: 인트로를 건너뛰고 바로 메인이 뜬다", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "01" })).toBeVisible({ timeout: 5_000 });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await context.close();
});

test("axe: 인트로(COURT ZERO) 화면", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("dialog", { name: "01 시작 화면" })).toBeVisible();
  await expectNoAxeViolations(page);
});

test("키보드: 인트로에서 Escape로 건너뛴다", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("dialog", { name: "01 시작 화면" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1, name: "01" })).toBeVisible();
});

test("axe: 오류 상태(로그인 실패·결제 빈 칸·추천 미선택)", async ({ page }) => {
  // 하이드레이션 전에 누르면 폼이 기본 제출되므로 다 불러온 뒤 입력한다.
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("이메일").fill("nobody@zero-one.shop");
  await page.getByLabel("비밀번호").fill("wrong-password");
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  await expect(page.getByText("이메일이나 비밀번호가 맞지 않습니다.")).toBeVisible({
    timeout: 15_000,
  });
  await expectNoAxeViolations(page);

  await page.goto("/recommend");
  await page.getByRole("button", { name: "추천 받기" }).click();
  await expect(page.getByText("자리를 골라 주세요.")).toBeVisible();
  await expectNoAxeViolations(page);

  await page.goto("/shop/products/plain-band-4mm");
  await page.getByRole("button", { name: "장바구니 담기" }).click();
  await demoLogin(page, "customer", "/checkout");
  await page.getByRole("button", { name: /결제하기/ }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "입력한 내용을 확인해 주세요" }),
  ).toBeVisible();
  await expectNoAxeViolations(page);
});

test.describe("모바일(390×844)", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("지도가 세로 배치에서도 접히지 않는다", async ({ page }) => {
    // 예전에는 flex 기준 크기 0 때문에 높이가 0이라 착륙 지점 버튼이 한곳에 겹쳤다(target-size 위반).
    await page.goto("/shop");
    const map = page.locator("[role='region'][aria-describedby='planet-map-help']");
    await expect(map).toBeVisible({ timeout: 30_000 });
    const height = await map.evaluate((element) => element.getBoundingClientRect().height);
    expect(height).toBeGreaterThan(300);
  });

  for (const path of [
    "/",
    "/shop",
    "/shop/category/rings",
    "/shop/products/meridian-navy-suit",
    "/cart",
    "/event",
    "/event/rings",
    "/consult",
    "/recommend",
    "/login",
  ]) {
    test(`axe: ${path}`, async ({ page }) => {
      if (path === "/") await skipIntro(page);
      await page.goto(path);
      await expect(page.locator("main").first()).toBeVisible();
      await expectNoAxeViolations(page, { ignoreContrast: path === "/event" });
    });
  }
});
