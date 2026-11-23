import { expect, test } from "@playwright/test";
import { demoLogin, expectNoAxeViolations } from "./helpers";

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

test("동작 줄이기: 인트로가 바로 착륙 상태로 시작한다", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByText("착륙 지점 · 대한민국 서울")).toBeVisible({ timeout: 5_000 });
  await context.close();
});
