/**
 * 화면 흐름 E2E: 인트로 → 메인 → 쇼핑몰 지도 → 구매(담기·로그인·시험 결제·주문 상세) → 이벤트 → 상담 → 추천 → 관리,
 * 그리고 언어 전환, 데모 데이터 유지·초기화, 가입, 브랜드 메타데이터.
 * 요소는 역할과 이름으로 찾는다(getByRole). 화면 문구가 바뀌면 테스트도 함께 고친다.
 */
import { expect, test } from "@playwright/test";
import { collectPageErrors, demoLogin, expectNoAxeViolations, skipIntro } from "./helpers";

test("인트로: 3·2·1 뒤 끝까지 굴려 내려가면 쇼핑몰로 들어간다", async ({ page }) => {
  const errors = collectPageErrors(page);
  await page.goto("/");
  const intro = page.getByRole("dialog", { name: "01 시작 화면" });
  await expect(intro).toBeVisible();
  await expect(intro.getByRole("heading", { level: 1, name: "01 제로원" })).toBeVisible();
  // 로딩이 걷혀 아래로 굴릴 수 있게 된 뒤, 키보드 End로 끝까지 내려간다.
  await expect(intro).toHaveCSS("overflow-y", "auto", { timeout: 20_000 });
  await intro.press("End");
  await expect(page).toHaveURL(/\/shop$/, { timeout: 15_000 });
  await expect(intro).toHaveCount(0);
  // 뒤로 가도 인트로가 다시 뜨지 않고 메인이 보인다.
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "01", exact: true })).toBeVisible();
  await expect(intro).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("인트로: 건너뛰기로 바로 메인을 쓰고, 다시 오면 인트로가 없다", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "건너뛰기", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("navigation", { name: "주 메뉴" })
    .getByRole("link", { name: "이벤트" })
    .click();
  await expect(page).toHaveURL(/\/event$/);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "01" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("인트로: 다른 날 다시 오면 짧게 보이고 메인으로 넘어간다", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("zero1-intro-seen", "1"));
  await page.goto("/");
  await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: 8000 });
  await expect(page.getByRole("heading", { level: 1, name: "01" })).toBeVisible();
});

test("메인: 모든 화면 축으로 가는 진입이 있다", async ({ page }) => {
  await skipIntro(page);
  await page.goto("/");
  const menu = page.getByRole("navigation", { name: "주 메뉴" });
  await expect(menu.getByRole("link", { name: "쇼핑몰" })).toHaveAttribute("href", "/shop");
  await expect(menu.getByRole("link", { name: "이벤트" })).toHaveAttribute("href", "/event");
  await expect(menu.getByRole("link", { name: "상담" })).toHaveAttribute("href", "/consult");
  const footer = page.getByRole("navigation", { name: "바닥 메뉴" });
  for (const [name, href] of [
    ["쇼핑몰", "/shop"],
    ["이벤트", "/event"],
    ["상담", "/consult"],
    ["추천", "/recommend"],
    ["관리", "/admin"],
  ] as const) {
    await expect(footer.getByRole("link", { name })).toHaveAttribute("href", href);
  }
  // 카테고리 카드와 추천 상품도 안쪽 화면으로 이어진다.
  await expect(page.getByRole("link", { name: "넥타이" })).toHaveAttribute(
    "href",
    "/shop/category/ties",
  );
  await expect(page.getByRole("link", { name: /상품 보기.*메리디안 네이비 슈트/ })).toHaveAttribute(
    "href",
    "/shop/products/meridian-navy-suit",
  );
  await page.getByRole("link", { name: "맞춤 추천 받기" }).click();
  await expect(page).toHaveURL(/\/recommend$/);
});

test("사진 벽: 기준을 바꾸고, 키보드로 골라 크게 보고, 상품으로 들어간다", async ({ page }) => {
  const errors = collectPageErrors(page);
  await page.goto("/shop");
  const wall = page.getByRole("region", { name: "상품 사진 벽" });
  await wall.getByRole("button", { name: "눌러서 시작" }).click();
  await expect(wall.getByRole("button", { name: "가격", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await wall.getByRole("button", { name: "색", exact: true }).click();
  await expect(page).toHaveURL(/#tone$/);
  // 가운데 사진에서 오른쪽 사진으로 옮겨 Enter로 크게 본다.
  const center = wall.getByRole("button", { name: /크게 보기$/ });
  const before = await center.textContent();
  await center.press("ArrowRight");
  await expect(center).not.toHaveText(before ?? "");
  await center.press("Enter");
  const view = page.getByRole("dialog", { name: /크게 보기$/ });
  await expect(view).toBeVisible();
  // 떠오르는 동안은 글자가 옅으므로 다 나타난 뒤에 대비를 잰다.
  await view.evaluate((element) =>
    Promise.all(element.getAnimations({ subtree: true }).map(({ finished }) => finished)),
  );
  await expectNoAxeViolations(page);
  // 꼬리표를 누르면 창이 닫히고 그 기준으로 늘어선다.
  await view
    .getByRole("group", { name: "비슷한 상품으로 가기" })
    .getByRole("button")
    .nth(1)
    .click();
  await expect(view).toHaveCount(0);
  await expect(page).toHaveURL(/#category$/);
  await center.press("Enter");
  await view.getByRole("link", { name: "상품 보기" }).click();
  await expect(page).toHaveURL(/\/shop\/products\//);
  expect(errors).toEqual([]);
});

test("사진 벽: 마우스로 사진을 눌러 크게 보고, Escape로 닫고, 목록으로도 고른다", async ({
  page,
}) => {
  await page.goto("/shop");
  const wall = page.getByRole("region", { name: "상품 사진 벽" });
  await wall.getByRole("button", { name: "눌러서 시작" }).click();
  await page.getByTestId("photo-wall").click({ position: { x: 300, y: 300 } });
  await expect(page.getByRole("dialog", { name: /크게 보기$/ })).toBeVisible();
  await expect(page).toHaveURL(/#[a-z0-9-]+-\d$/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await wall.getByRole("link", { name: "목록으로 보기" }).click();
  await page
    .getByRole("navigation", { name: "카테고리 목록" })
    .getByRole("link", { name: "넥타이" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "넥타이" })).toBeVisible();
});

test("상품 찾기: 가격대·스타일로 거르고, 찜하고, 검색하고, 최근 본 상품이 남는다", async ({
  page,
}) => {
  const errors = collectPageErrors(page);
  // 거르기: 가격대 링크를 누르면 주소에 조건이 붙고 개수 안내가 바뀐다.
  await page.goto("/shop/category/rings");
  await page
    .getByRole("navigation", { name: "가격대" })
    .getByRole("link", { name: "10만 원 미만" })
    .click();
  await expect(page).toHaveURL(/price=under-100k/);
  await expect(page.getByRole("status").filter({ hasText: /개 상품$/ })).toBeVisible();

  // 찜: 첫 카드의 하트를 누르면 눌린 상태가 되고, 찜 목록 화면에 나온다.
  const wish = page.getByRole("button", { name: /찜하기$/ }).first();
  await wish.click();
  await expect(wish).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "찜한 상품" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "찜한 상품" })).toBeVisible();
  await expect(page.getByText("찜한 상품 1개")).toBeVisible();

  // 검색: 머리글의 검색으로 가서 낱말을 넣으면 결과 수를 알려 준다.
  await page.getByRole("link", { name: "상품 검색" }).click();
  const box = page.getByRole("searchbox", { name: "검색어" });
  await box.fill("navy suit");
  await box.press("Enter");
  await expect(page).toHaveURL(/q=navy/);
  await expect(page.getByText(/검색 결과 \d+개/)).toBeVisible();

  // 최근 본 상품: 상품 둘을 차례로 열면 두 번째 상품 화면에 첫 상품이 보인다.
  await page.goto("/shop/products/meridian-navy-suit");
  // 기록은 화면이 붙은 뒤(하이드레이션 뒤)에 남으므로, 저장소에 남을 때까지 기다렸다가 다음 상품으로 간다.
  await expect
    .poll(() => page.evaluate(() => window.localStorage.getItem("01-recent")))
    .toContain("meridian-navy-suit");
  await page.goto("/shop/products/orbit-01-black");
  const recent = page.getByRole("region", { name: "최근 본 상품" });
  await expect(recent.getByRole("link")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("상품 그림 크게 보기: 열고, 원래 크기로 바꾸고, Esc로 닫으면 버튼으로 초점이 돌아온다", async ({
  page,
}) => {
  await page.goto("/shop/products/orbit-01-black");
  const open = page.getByRole("button", { name: /그림 크게 보기$/ });
  await open.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  // 원래 크기(800px)로 바꾸면 그림이 800px 너비가 된다.
  await dialog.getByRole("button", { name: "원래 크기로 보기" }).click();
  await expect(dialog.getByRole("button", { name: "화면에 맞추기" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(await dialog.getByRole("img").evaluate((img) => img.getBoundingClientRect().width)).toBe(
    800,
  );
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
});

test("구매 흐름: 담기 → 데모 손님 로그인 → 시험 결제 → 주문 상세", async ({ page }) => {
  const errors = collectPageErrors(page);
  await page.goto("/shop/products/orbit-01-black");
  await page.getByRole("button", { name: "장바구니 담기" }).click();
  await expect(page.getByRole("status").filter({ hasText: "장바구니에 담았습니다" })).toBeVisible();
  await expect(page.getByRole("link", { name: "장바구니 1개" })).toBeVisible();

  await demoLogin(page, "customer", "/checkout");
  await expect(page.getByRole("heading", { level: 1, name: "주문·결제" })).toBeVisible();

  // 빈 칸으로 제출하면 오류 요약(role="alert")과 칸별 오류가 보여야 한다.
  await page.getByRole("button", { name: /결제하기/ }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "입력한 내용을 확인해 주세요" }),
  ).toBeVisible();
  await expect(page.getByLabel("휴대폰 번호")).toHaveAttribute("aria-invalid", "true");

  await page.getByLabel("휴대폰 번호").fill("010-1234-5678");
  await page.getByLabel("우편번호").fill("04524");
  await page.getByLabel("주소").fill("서울특별시 중구 세종대로 110");
  await page.getByLabel("카드 번호").fill("4000 0000 0000 0002");
  await page.getByLabel("유효기간(MM/YY)").fill("12/30");
  await page.getByLabel("CVC").fill("123");
  // 쿠폰: 없는 코드는 칸에 오류가 붙고(Enter는 주문서를 제출하지 않음), 맞는 코드는 결제 금액에서 빠진다.
  const coupon = page.getByLabel("쿠폰 코드(선택)");
  await coupon.fill("NOPE");
  await coupon.press("Enter");
  await expect(coupon).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("쓸 수 없는 쿠폰 코드입니다.")).toBeVisible();
  await coupon.fill("zero01");
  await page.getByRole("button", { name: "적용", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "ZERO01 적용" })).toContainText(
    "₩10,000",
  );
  await expect(page.getByRole("button", { name: "₩221,200 결제하기" })).toBeVisible();
  // 금액 내역에도 쿠폰 할인 줄이 생기고 결제 금액이 같다.
  const summary = page.getByRole("region", { name: "금액 내역" });
  await expect(summary).toContainText("쿠폰 할인(ZERO01)");
  await expect(summary).toContainText("₩221,200");
  // 결제 금액의 1%(₩2,212)가 적립 예정으로 보인다.
  await expect(summary).toContainText("적립 예정");
  await expect(summary).toContainText("₩2,212");
  await page.getByLabel("주문 내용을 확인했고 결제에 동의합니다.").check();
  await page.getByRole("button", { name: /결제하기/ }).click();
  await expect(page.getByRole("alert").filter({ hasText: "거절" })).toBeVisible();

  await page.getByLabel("카드 번호").fill("4242 4242 4242 4242");
  await page.getByRole("button", { name: /결제하기/ }).click();
  await expect(page).toHaveURL(/\/orders\/ord-.+\?paid=1/);
  await expect(page.getByRole("status").filter({ hasText: "결제가 끝났습니다" })).toBeVisible();
  await expect(page.getByText("오르빗 01 블랙 × 1")).toBeVisible();
  await expect(page.getByRole("link", { name: "장바구니 0개" })).toBeVisible();

  // 방금 한 주문은 아직 보내기 전이라 취소할 수 있다. 한 번 더 물은 뒤 취소되고 상태 표시가 바뀐다.
  await page.getByRole("button", { name: "주문 취소" }).click();
  await expect(page.getByText("이 주문을 취소할까요?")).toBeVisible();
  await page.getByRole("button", { name: "취소하기" }).click();
  await expect(page.getByRole("status").filter({ hasText: "주문을 취소했습니다" })).toBeVisible();
  await expect(page.getByText("취소", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "주문 취소" })).toHaveCount(0);

  // 같은 상품 다시 담기: 주문 품목이 장바구니에 다시 들어가고 결과를 알린다.
  await page.getByRole("button", { name: "같은 상품 다시 담기" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "1개 품목을 장바구니에 담았습니다" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "장바구니 1개" })).toBeVisible();
  // 품목 이름은 상품 상세로 가는 링크다.
  await expect(page.getByRole("link", { name: "오르빗 01 블랙" })).toHaveAttribute(
    "href",
    /\/shop\/products\/orbit-01-black\/?$/,
  );

  // 주문 내역에도 바뀐 상태가 보인다.
  await page.goto("/orders");
  await expect(page.getByRole("table")).toContainText("취소");
  expect(errors).toEqual([]);
});

test("목록: 가격대 다이얼을 끌거나 눈금을 누르면 그 가격대의 상품만 남는다", async ({ page }) => {
  await page.goto("/shop/category/rings");
  const prices = page.getByRole("navigation", { name: "가격대" });
  await expect(page.getByRole("status").filter({ hasText: "8개 상품" })).toBeVisible();
  // 다이얼을 왼쪽으로 한 칸 끈다.
  // 다이얼은 목록과 따로 그려지므로 나타난 뒤에 자리를 잰다.
  await expect(prices).toBeVisible();
  const box = await prices.boundingBox();
  if (!box) throw new Error("다이얼이 없음");
  const middle = { x: box.x + box.width / 2, y: box.y + 70 };
  await page.mouse.move(middle.x, middle.y);
  await page.mouse.down();
  await page.mouse.move(middle.x - 140, middle.y, { steps: 6 });
  await page.mouse.up();
  await expect(page).toHaveURL(/price=under-100k/);
  await expect(prices.getByRole("link", { name: "10만 원 미만" })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await expect(page.getByRole("status").filter({ hasText: "2개 상품" })).toBeVisible();
  await prices.getByRole("link", { name: "전체" }).click();
  await expect(page.getByRole("status").filter({ hasText: "8개 상품" })).toBeVisible();
});

test("상세: 다이얼을 키보드로 돌리면 상품이 그 각도로 돈다", async ({ page }) => {
  await page.goto("/shop/products/orbit-01-black");
  const dial = page.getByRole("slider", { name: "오르빗 01 블랙 돌려 보기" });
  await dial.focus();
  await dial.press("ArrowRight");
  await dial.press("ArrowRight");
  await expect(dial).toHaveAttribute("aria-valuetext", "45°");
  await expect(page.locator("[data-frame]")).toHaveAttribute("data-frame", "2");
  // 처음에서 거꾸로 돌리면 한 바퀴의 끝으로 이어진다.
  for (let turn = 0; turn < 3; turn += 1) await dial.press("ArrowLeft");
  await expect(dial).toHaveAttribute("aria-valuetext", "337.5°");
});

test("이벤트: 왼쪽 점으로 할인 목록까지 가고, 카드에서 할인 상품으로 이동", async ({ page }) => {
  await page.goto("/event");
  await expect(
    page.getByRole("heading", { level: 1, name: "불꽃처럼 잠깐, 타오르는 가격을." }),
  ).toBeVisible();
  // 아직 오지 않은 장면의 링크는 숨어 있다.
  const main = page.getByRole("main");
  const tie = main.getByRole("link", { name: "넥타이 최대 40% 할인", exact: true }).first();
  await expect(tie).toBeHidden();
  const scenes = page.getByRole("navigation", { name: "이벤트 장면" });
  await scenes.getByRole("button", { name: "할인 목록" }).click();
  await expect(scenes.getByRole("button", { name: "할인 목록" })).toHaveAttribute(
    "aria-current",
    "step",
  );
  await expect(tie).toBeVisible();
  await tie.click();
  await expect(page).toHaveURL(/\/event\/ties$/);
  await expect(page.getByRole("heading", { level: 1, name: /넥타이 최대 40% 할인/ })).toBeVisible();
  const pagination = page.getByRole("navigation", { name: "페이지 이동" });
  await expect(pagination.getByRole("link", { name: "페이지 1" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await pagination.getByRole("link", { name: "다음 페이지" }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(pagination.getByRole("link", { name: "페이지 2" })).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("이벤트: 움직임 줄이기에서도 모든 장면을 보고, 목록으로도 할인에 간다", async ({
  browser,
}) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/event");
  const scenes = page.getByRole("navigation", { name: "이벤트 장면" });
  await scenes.getByRole("button", { name: "이야기" }).click();
  await expect(page.getByText("좋아하는 것에, 솔직하게.")).toBeVisible();
  const list = page.getByRole("region", { name: "할인 목록" });
  await expect(list.getByRole("link")).toHaveCount(6);
  await list.getByRole("link", { name: /반지 최대/ }).click();
  await expect(page).toHaveURL(/\/event\/rings$/);
  await context.close();
});
test("상담: 실시간 서버가 없으면 브라우저 안 상담 봇이 답한다", async ({ page }) => {
  await page.goto("/consult");
  await expect(page.getByTestId("consult-status")).toContainText("브라우저 안 상담 봇");
  await page.getByLabel("메시지").fill("결혼식 하객 넥타이 추천해 주세요");
  await page.getByRole("button", { name: "보내기" }).click();
  const log = page.getByRole("log", { name: "대화 내용" });
  await expect(log).toContainText("이런 상품은 어떠세요?");
  await expect(log.getByRole("link", { name: /보기$/ }).first()).toBeVisible();
  await page.getByRole("button", { name: "배송은 얼마나 걸려요?" }).click();
  await expect(log).toContainText("당일 출고");
});

test("추천: 자리·스타일·예산을 고르면 조건에 맞는 상품을 보여 준다", async ({ page }) => {
  await page.goto("/recommend");
  await page.getByRole("button", { name: "추천 받기" }).click();
  await expect(page.getByText("자리를 골라 주세요.")).toBeVisible();
  await page.getByLabel("결혼식").check();
  await page.getByLabel("클래식").check();
  await page.getByLabel("₩200,000 이하").check();
  await page.getByRole("button", { name: "추천 받기" }).click();
  await expect(page.getByRole("heading", { name: /추천 결과 \d+개/ })).toBeVisible();
});

test("관리: 데모 관리자는 대시보드·주문 상태 변경을 쓸 수 있다", async ({ page }) => {
  await demoLogin(page, "admin");
  await expect(page.getByRole("heading", { level: 1, name: "관리 · 대시보드" })).toBeVisible();
  await expect(page.getByText("30일 매출")).toBeVisible();
  // 집계 기간을 7일로 바꾸면 주소와 지표 이름이 바뀐다.
  await page
    .getByRole("navigation", { name: "집계 기간" })
    .getByRole("link", { name: "7일" })
    .click();
  await expect(page).toHaveURL(/days=7/);
  await expect(page.getByText("7일 매출")).toBeVisible();
  await page.getByRole("link", { name: "주문", exact: true }).click();
  // 주문 목록은 CSV 파일로 내려받을 수 있다(브라우저 안에서 만든 파일).
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "CSV로 내려받기" }).click();
  expect((await download).suggestedFilename()).toMatch(/^01-orders-30d-\d{4}-\d{2}-\d{2}\.csv$/);
  await expect(
    page.getByRole("status").filter({ hasText: "CSV 파일로 내려받았습니다" }),
  ).toBeVisible();
  const select = page.getByLabel("ord-0010 상태 바꾸기");
  await select.selectOption("cancelled");
  await page.getByRole("button", { name: "저장 · ord-0010" }).click();
  await expect(page.getByRole("status").filter({ hasText: "ord-0010 상태를 취소" })).toBeVisible();
  // 바꾼 상태는 브라우저 데모 DB에 남아 새로 고쳐도 그대로다.
  await page.reload();
  await expect(page.getByLabel("ord-0010 상태 바꾸기")).toHaveValue("cancelled");

  // 상품 재고를 0으로 고치면 상품 상세가 "품절"로 보이고 담기 버튼이 잠긴다.
  await page.getByRole("link", { name: "상품", exact: true }).click();
  const stock = page.getByLabel("오르빗 01 블랙 재고");
  await stock.fill("0");
  await page.getByRole("button", { name: "저장 · 오르빗 01 블랙" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "오르빗 01 블랙 재고를 0개로" }),
  ).toBeVisible();
  await page.goto("/shop/products/orbit-01-black");
  await expect(page.getByText("품절", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "장바구니 담기" })).toBeDisabled();
});

test("관리: 상품 이름과 정가를 고치면 목록·상세·장바구니에 보이고, 잘못 적으면 그 칸에 까닭이 이어진다", async ({
  page,
}) => {
  await demoLogin(page, "admin");
  // 이미 끝난 주문의 내용을 적어 두었다가 편집 뒤와 견준다.
  await page.goto("/orders/ord-0010");
  const order = page.getByRole("main");
  await expect(order.getByRole("heading", { level: 1 })).toBeVisible();
  const before = await order.innerText();

  await page.goto("/admin/products");
  const name = page.getByLabel("오르빗 01 블랙 이름", { exact: true });
  const price = page.getByLabel("오르빗 01 블랙 정가(원)", { exact: true });
  const save = page.getByRole("button", { name: "오르빗 01 블랙 이름·정가 저장" });
  await name.fill(" ");
  await price.fill("-5000");
  await save.click();
  await expect(name).toBeFocused();
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await expect(name).toHaveAccessibleDescription("이름을 1~60자로 적어 주세요.");
  await expect(price).toHaveAccessibleDescription(/정가를 1~10,000,000 사이의 정수/);
  await expectNoAxeViolations(page);

  await name.fill("오르빗 새벽 에디션");
  await price.fill("백만 원");
  await save.click();
  await expect(price).toBeFocused();
  await price.fill("1000000");
  await save.click();
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "오르빗 새벽 에디션의 이름과 정가를 저장했습니다." }),
  ).toBeVisible();

  // 상품 목록(카테고리)과 상세, 장바구니에 새 이름과 정가가 보인다.
  await page.goto("/shop/category/sunglasses");
  const card = page.getByRole("main").getByRole("link", { name: /오르빗 새벽 에디션/ });
  await expect(card).toContainText("1,000,000");
  await card.click();
  await expect(page.getByRole("heading", { level: 1, name: "오르빗 새벽 에디션" })).toBeVisible();
  // 탭 제목도 옛 이름으로 남지 않는다.
  await expect(page).toHaveTitle(/오르빗 새벽 에디션/);
  await expect(page.getByRole("main")).toContainText("1,000,000");
  await page.getByRole("button", { name: "장바구니 담기" }).click();
  await page.goto("/cart");
  await expect(page.getByRole("link", { name: "오르빗 새벽 에디션" })).toBeVisible();
  await expect(page.getByRole("main")).toContainText("1,000,000");

  await page.goto("/orders/ord-0010");
  await expect(order.getByRole("heading", { level: 1 })).toBeVisible();
  await expect.poll(() => order.innerText()).toBe(before);
});

test("관리: 행성 지도에서 카테고리를 고르면 표가 그 카테고리만 보인다", async ({ page }) => {
  await demoLogin(page, "admin");
  await page.goto("/admin/products");
  const rows = page.getByRole("table").getByRole("row");
  await expect(rows).toHaveCount(49);
  const map = page.getByRole("region", { name: "01 행성 지도" });
  await map.getByRole("button", { name: "반지" }).click();
  await expect(page.getByRole("status").filter({ hasText: "반지 8개" })).toBeVisible();
  await expect(rows).toHaveCount(9);
  await page.getByRole("button", { name: "전체 보기" }).click();
  await expect(rows).toHaveCount(49);
});

test("관리: 인트로에서 내려갈 지역을 지도에서 골라 저장한다", async ({ page }) => {
  await demoLogin(page, "admin");
  await page
    .getByRole("navigation", { name: "관리" })
    .getByRole("link", { name: "인트로 지역" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "관리 · 인트로 지역" })).toBeVisible();
  // 고른 지점을 다시 누르면 풀리고, 고르지 않으면 저장할 수 없다.
  const site = page.getByRole("button", { name: "서울, 광화문" });
  const save = page.getByRole("button", { name: "이 지역으로 저장" });
  await expect(site).toHaveAttribute("aria-pressed", "true");
  await site.click();
  await expect(save).toBeDisabled();
  await site.click();
  await save.click();
  await expect(
    page.getByRole("status").filter({ hasText: "서울, 광화문(으)로 저장했습니다." }),
  ).toBeVisible();
});

test("관리: 대시보드 차트의 축 눈금 글자가 차트 밖으로 잘리지 않는다", async ({ page }) => {
  // README 스크린샷과 같은 1440×900에서 마지막 눈금(날짜·금액)이 오른쪽 여백을 넘던 문제를 막는다.
  await page.setViewportSize({ width: 1440, height: 900 });
  await demoLogin(page, "admin");
  const figures = page.getByRole("figure");
  await expect(figures).toHaveCount(2);
  await expect(figures.first().locator("svg text").first()).toBeAttached();
  // 차트는 장식(aria-hidden)이라 역할로 찾을 수 없어, 그림 안 SVG 글자의 상자를 SVG 너비와 비교한다.
  const overflow = await page.evaluate(() =>
    [...document.querySelectorAll("figure svg")].flatMap((svg) => {
      const width = svg.getBoundingClientRect().width;
      return [...svg.querySelectorAll("text")]
        .map((text) => ({ label: text.textContent, box: text.getBBox() }))
        .filter(({ box }) => box.x < 0 || box.x + box.width > width)
        .map(({ label }) => label);
    }),
  );
  expect(overflow).toEqual([]);
});

test("손님은 관리 화면을 볼 수 없다", async ({ page }) => {
  await demoLogin(page, "customer");
  await page.goto("/admin");
  await expect(page.getByRole("alert").filter({ hasText: "관리자만" })).toHaveText(
    "관리자만 볼 수 있는 화면입니다.",
  );
});

test("언어를 영어로 바꾸면 같은 화면의 영어판(/en)으로 가고, 다시 한국어로 돌아온다", async ({
  page,
}) => {
  await page.goto("/shop/category/ties");
  await page.getByRole("button", { name: "언어: English" }).click();
  await expect(page).toHaveURL(/\/en\/shop\/category\/ties$/);
  await expect(page.getByRole("link", { name: "Event" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  // 영어판 안의 링크도 /en 아래로 이어진다.
  await page
    .getByRole("navigation", { name: "Main menu" })
    .getByRole("link", { name: "Event" })
    .click();
  await expect(page).toHaveURL(/\/en\/event$/);
  await page.getByRole("button", { name: "Language: 한국어" }).click();
  await expect(page).toHaveURL(/\/event$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "ko");
});

test("데모 데이터는 새로 고쳐도 남고, 초기화하면 처음 상태로 돌아간다", async ({ page }) => {
  await demoLogin(page, "customer", "/orders");
  await expect(page.getByRole("heading", { level: 1, name: "주문 내역" })).toBeVisible();
  // 시드 주문(ord-0001)의 상세는 주소로 바로 열어도 뜬다(브라우저에서 만든 주문 번호도 같은 화면이 받는다).
  await page.goto("/orders/ord-0001");
  await expect(page.getByRole("heading", { level: 1, name: "주문 상세" })).toBeVisible();
  await expect(page.getByText("주문 번호 ord-0001")).toBeVisible();

  await page.goto("/shop/products/plain-band-4mm");
  await page.getByRole("button", { name: "장바구니 담기" }).click();
  await page.goto("/checkout");
  await page.getByText("계좌이체").click();
  await page.getByLabel("휴대폰 번호").fill("010-1234-5678");
  await page.getByLabel("우편번호").fill("04524");
  await page.getByLabel("주소").fill("서울특별시 중구 세종대로 110");
  await page.getByLabel("주문 내용을 확인했고 결제에 동의합니다.").check();
  await page.getByRole("button", { name: /결제하기/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "결제가 끝났습니다" })).toBeVisible();
  const orderUrl = page.url();

  await page.reload();
  await expect(page.getByText("플레인 밴드 4mm × 1")).toBeVisible();
  await page.goto("/orders");
  await expect(page.getByRole("table").getByRole("row")).toHaveCount(5);

  await page.getByRole("button", { name: "데모 데이터 초기화" }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Forders$/);
  await expect(page.getByRole("link", { name: "로그인" })).toBeVisible();
  await demoLogin(page, "customer", "/orders");
  await expect(page.getByRole("table").getByRole("row")).toHaveCount(4);
  await page.goto(orderUrl);
  await expect(
    page.getByRole("alert").filter({ hasText: "찾는 페이지가 없습니다." }),
  ).toBeVisible();
});

test("데모에서 가입하면 그 계정으로 로그인되고, 로그아웃 뒤 같은 비밀번호로 다시 들어온다", async ({
  page,
}) => {
  await page.goto("/signup?next=/orders");
  await page.getByLabel("이름").fill("새 손님");
  await page.getByLabel("이메일").fill("new-guest@example.com");
  await page.getByLabel("비밀번호").fill("guest-pass-1");
  await page.getByRole("button", { name: "가입하기" }).click();
  await expect(page).toHaveURL(/\/orders$/);
  await expect(page.getByText("새 손님 님")).toBeVisible();
  await expect(page.getByText("아직 주문이 없습니다.")).toBeVisible();
  await page.getByRole("button", { name: "로그아웃" }).click();
  await expect(page).toHaveURL(/\/shop$/);
  await page.goto("/login");
  await page.getByLabel("이메일").fill("new-guest@example.com");
  await page.getByLabel("비밀번호").fill("wrong-pass-1");
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "이메일이나 비밀번호가 맞지 않습니다." }),
  ).toBeVisible();
  await page.getByLabel("비밀번호").fill("guest-pass-1");
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  await expect(page.getByText("새 손님 님")).toBeVisible();
});

test("브랜드: 머리글 로고(대체 텍스트 01)·파비콘·공유 이미지 메타데이터", async ({
  page,
  request,
}) => {
  await page.goto("/shop");
  const logo = page.getByRole("banner").getByRole("img", { name: "01" });
  await expect(logo).toBeVisible();
  await expect(logo).toHaveAttribute("src", /\/brand\/logo\.svg/);
  const ogImage = await page.locator('meta[property="og:image"]').first().getAttribute("content");
  expect(ogImage).toMatch(/^https?:\/\/.+\/opengraph-image/);
  await expect(page.locator('meta[name="twitter:image"]').first()).toHaveAttribute(
    "content",
    /twitter-image/,
  );
  await expect(page.locator('meta[property="og:image:alt"]').first()).toHaveAttribute(
    "content",
    /01 제로원/,
  );
  for (const path of [
    "/favicon.ico",
    "/icon.png",
    "/apple-icon.png",
    "/brand/logo.svg",
    new URL(ogImage ?? "").pathname,
  ]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
  }
});
