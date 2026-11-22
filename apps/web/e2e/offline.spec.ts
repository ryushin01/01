import { expect, test } from "@playwright/test";
import { demoLogin, expectNoAxeViolations } from "./helpers";

/**
 * 오프라인 검사: localhost 밖으로 나가는 요청을 모두 끊어도 모든 화면 축이 내용과 함께 뜬다.
 * (글꼴·상품 이미지·지구 마스크·결제·상담 봇이 모두 저장소 안에 있다)
 */
test.beforeEach(async ({ context }) => {
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return url.hostname === "localhost" || url.hostname === "127.0.0.1"
      ? route.continue()
      : route.abort("internetdisconnected");
  });
});

const SCREENS: Array<{ path: string; text: RegExp | string }> = [
  { path: "/", text: "01이 지구에 내려앉는 곳" },
  { path: "/shop", text: "01 행성 지도" },
  { path: "/shop/category/suits", text: "메리디안 네이비 슈트" },
  { path: "/shop/products/freshwater-pearl-necklace", text: "담수 진주 목걸이" },
  { path: "/event", text: "행성 목록" },
  { path: "/event/rings", text: "반지 할인 상품" },
  { path: "/consult", text: "브라우저 안 상담 봇" },
  { path: "/recommend", text: "어떤 자리인가요?" },
];

for (const screen of SCREENS) {
  test(`오프라인: ${screen.path}`, async ({ page }) => {
    const external: string[] = [];
    page.on("request", (request) => {
      const host = new URL(request.url()).hostname;
      if (host !== "localhost" && host !== "127.0.0.1") external.push(request.url());
    });
    await page.goto(screen.path);
    await expect(page.getByText(screen.text).first()).toBeVisible();
    // 깨진 그림이 없어야 한다.
    const broken = await page.evaluate(() =>
      Array.from(document.images)
        .filter((image) => image.complete && image.naturalWidth === 0 && image.loading !== "lazy")
        .map((image) => image.src),
    );
    expect(broken).toEqual([]);
    expect(external).toEqual([]);
    await expectNoAxeViolations(page);
  });
}

test("오프라인: 데모 로그인·결제·관리 화면", async ({ page }) => {
  await page.goto("/shop/products/plain-band-4mm");
  await page.getByRole("button", { name: "장바구니 담기" }).click();
  await demoLogin(page, "customer", "/checkout");
  await page.getByLabel("결제 수단").first().isVisible();
  await page.getByText("계좌이체").click();
  await page.getByLabel("휴대폰 번호").fill("010-1234-5678");
  await page.getByLabel("우편번호").fill("04524");
  await page.getByLabel("주소").fill("서울특별시 중구 세종대로 110");
  await page.getByLabel("주문 내용을 확인했고 결제에 동의합니다.").check();
  await page.getByRole("button", { name: /결제하기/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "결제가 끝났습니다" })).toBeVisible();

  await page.context().clearCookies();
  await demoLogin(page, "admin");
  await expect(page.getByText("30일 매출")).toBeVisible();
});
