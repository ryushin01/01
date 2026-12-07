/**
 * 선글라스 가상 착용 E2E. 진짜 카메라 대신 크롬의 시험용 가짜 카메라로 켜서, 모델을 불러오고 얼굴을 찾는 단계까지 간다.
 * TensorFlow.js와 모델은 버튼을 누른 뒤에만 받고, 모든 요청은 이 서버 안에서 끝난다(바깥 주소로 나가지 않는다).
 * 가짜 카메라에는 얼굴이 없어 "실제로 얼굴에 씌우는 장면"은 자동으로 확인하지 못한다.
 */
import { expect, test } from "@playwright/test";
import { collectPageErrors, expectNoAxeViolations } from "./helpers";

// 카메라 권한을 미리 허용하고, 크롬에 가짜 카메라 장치를 쓰라고 알린다.
test.use({
  permissions: ["camera"],
  launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] },
});

test("선글라스 상품에서 카메라를 켜면 저장소 안 모델로 얼굴을 찾는다", async ({ page }) => {
  const errors = collectPageErrors(page);
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.goto("/shop/products/orbit-01-black");
  const start = page.getByRole("button", { name: "카메라 켜고 써 보기" });
  await expect(start).toBeVisible();
  expect(requests.some((url) => url.includes("/models/blazeface/"))).toBe(false);
  await expectNoAxeViolations(page);

  await start.click();
  const status = page.getByRole("status").filter({ hasText: /얼굴을 화면 가운데|씌웠습니다/ });
  await expect(status).toBeVisible({ timeout: 30_000 });
  expect(requests.some((url) => url.endsWith("/models/blazeface/model.json"))).toBe(true);
  const origin = new URL(page.url()).origin;
  expect(requests.filter((url) => /^https?:/.test(url) && !url.startsWith(origin))).toEqual([]);
  await expectNoAxeViolations(page);

  await page.getByRole("button", { name: "카메라 끄기" }).click();
  await expect(start).toBeVisible();
  expect(errors).toEqual([]);
});

test("선글라스가 아닌 상품에는 착용 버튼이 없다", async ({ page }) => {
  await page.goto("/shop/products/meridian-navy-suit");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "카메라 켜고 써 보기" })).toHaveCount(0);
});
