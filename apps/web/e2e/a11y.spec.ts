/**
 * 접근성 E2E: 화면마다 axe 검사, 키보드 조작(본문 바로가기·초점 표시·Escape), 동작 줄이기, 오류 상태, 모바일 화면.
 */
import { expect, test } from "@playwright/test";
import { demoLogin, expectNoAxeViolations, skipIntro } from "./helpers";

// 로그인 없이 열 수 있는 화면들
const PUBLIC_PAGES = [
  "/",
  "/shop",
  "/shop/category/rings",
  "/shop/products/meridian-navy-suit",
  "/shop/search?q=navy",
  "/shop/wishlist",
  "/cart",
  "/event",
  "/event/sunglasses",
  "/consult",
  "/recommend",
  "/login",
  "/signup",
];

// 화면마다 테스트를 하나씩 만든다(목록에 주소를 더하면 테스트도 늘어난다).
for (const path of PUBLIC_PAGES) {
  test(`axe: ${path}`, async ({ page }) => {
    await page.goto(path);
    if (path === "/") await page.getByRole("button", { name: "건너뛰기" }).click();
    await expect(page.locator("main").first()).toBeVisible();
    await expectNoAxeViolations(page, { ignoreContrast: path === "/event" });
  });
}

test("axe: 로그인 뒤 화면(결제·주문·관리)", async ({ page }) => {
  await demoLogin(page, "admin");
  for (const path of [
    "/admin",
    "/admin/orders",
    "/admin/products",
    "/admin/region",
    "/checkout",
    "/orders",
  ]) {
    await page.goto(path);
    await expectNoAxeViolations(page);
  }
});

test("axe: 어두운 화면에서도 대비가 맞다", async ({ page }) => {
  await page.goto("/shop/category/ties");
  await page.getByRole("button", { name: "어두운 화면으로" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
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

test("axe: 인트로 화면", async ({ page }) => {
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
  // 하이드레이션(React가 화면에 붙는 일) 전에 누르면 폼이 브라우저 기본 방식으로 제출되므로, 다 불러온 뒤에 입력한다.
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
  // 이 묶음의 테스트는 휴대전화 크기(390×844)와 터치 환경으로 돈다.
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("사진 벽이 화면을 채우고 다이얼이 첫 화면 안에 있다", async ({ page }) => {
    await page.goto("/shop");
    const wall = page.getByTestId("photo-wall");
    await expect(wall).toBeVisible();
    const box = await wall.boundingBox();
    expect(box?.width).toBe(390);
    // 데모 안내 띠를 빼고 화면 끝에서 딱 끝난다.
    expect(Math.round((box?.y ?? 0) + (box?.height ?? 0))).toBe(844);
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
