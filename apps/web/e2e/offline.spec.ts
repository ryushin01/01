/**
 * 오프라인 E2E: 사이트 밖으로 나가는 요청을 모두 끊어도 모든 화면과 주요 흐름이 내용과 함께 뜨는지 확인한다.
 * 글꼴·상품 이미지·셰이더·결제·상담 봇·데모 DB가 모두 저장소 안에 있어야 통과한다.
 * 화면마다 보는 것: 내용(제목·문구) · 바깥 요청 0건 · 깨진 그림 0개 · 오류 화면이나 끝나지 않는 로딩 없음 · axe
 * 배포본도 같은 검사를 돌릴 수 있다: E2E_BASE_URL=<주소> bunx playwright test --project=offline
 */
import { expect, type Page, test } from "@playwright/test";
import { collectPageErrors, demoLogin, expectNoAxeViolations, skipIntro } from "./helpers";

// "안쪽"으로 치는 호스트. 평소에는 localhost, 배포본 검사(E2E_BASE_URL)면 그 주소만.
const ALLOWED_HOSTS = new Set(
  [
    "localhost",
    "127.0.0.1",
    process.env.E2E_BASE_URL && new URL(process.env.E2E_BASE_URL).hostname,
  ].filter((host): host is string => Boolean(host)),
);
const isLocal = (url: string) => ALLOWED_HOSTS.has(new URL(url).hostname);

/**
 * 바깥으로 나가는 요청을 끊고(route.abort), 시도한 주소를 배열에 모은다. 테스트 끝에 이 배열이 비어 있어야 한다.
 */
function blockExternal(page: Page): string[] {
  const external: string[] = [];
  page.on("request", (request) => {
    const url = request.url();
    if (/^https?:|^wss?:/.test(url) && !isLocal(url)) external.push(url);
  });
  return external;
}

test.beforeEach(async ({ context }) => {
  await context.route("**/*", (route) =>
    isLocal(route.request().url()) ? route.continue() : route.abort("internetdisconnected"),
  );
});

/**
 * 내용이 다 뜬 상태인지: 오류 화면·로딩 표시(aria-busy)가 없고, 깨진 그림(naturalWidth가 0)이 없다.
 */
async function expectSettled(page: Page) {
  await expect(page.getByText("문제가 생겼습니다. 잠시 뒤 다시 시도해 주세요.")).toHaveCount(0);
  await expect(page.locator("[aria-busy='true']")).toHaveCount(0, { timeout: 15_000 });
  const broken = await page.evaluate(() =>
    Array.from(document.images)
      .filter((image) => image.complete && image.naturalWidth === 0 && image.loading !== "lazy")
      .map((image) => image.src),
  );
  expect(broken).toEqual([]);
}

interface Screen {
  path: string;
  /** 화면에 꼭 보여야 하는 문구 */
  text: RegExp | string;
  /** 레퍼런스 색을 그대로 쓴 화면(이벤트 행성 지도)만 대비 규칙을 끈다(a11y.spec과 같은 기준). */
  ignoreContrast?: boolean;
}

// 카테고리마다 열어 볼 상품 하나씩
const CATEGORY_PRODUCTS = [
  ["sunglasses", "orbit-01-black", "오르빗 01 블랙"],
  ["suits", "meridian-navy-suit", "메리디안 네이비 슈트"],
  ["ties", "grenadine-navy-tie", "그레나딘 네이비 타이"],
  ["bracelets", "curb-chain-bracelet-silver", "커브 체인 팔찌 실버"],
  ["rings", "cushion-signet-silver", "쿠션 시그넷 링 실버"],
  ["necklaces", "graduated-link-necklace", "그래듀에이티드 링크 목걸이"],
] as const;

// 열어 볼 공개 화면과, 그 화면에 꼭 보여야 하는 글
const PUBLIC_SCREENS: Screen[] = [
  { path: "/", text: "쇼핑몰 둘러보기" },
  { path: "/shop", text: "01 행성 지도" },
  ...CATEGORY_PRODUCTS.flatMap(([category, slug, name]): Screen[] => [
    { path: `/shop/category/${category}`, text: name },
    { path: `/shop/products/${slug}`, text: name },
    { path: `/event/${category}`, text: "할인 상품" },
  ]),
  { path: "/shop/products/freshwater-pearl-necklace", text: "담수 진주 목걸이" },
  { path: "/cart", text: "장바구니" },
  { path: "/event", text: "행성 목록", ignoreContrast: true },
  { path: "/consult", text: "선물용 반지 추천해 주세요" },
  { path: "/recommend", text: "어떤 자리인가요?" },
  { path: "/login", text: "손님으로 둘러보기" },
  { path: "/signup", text: "관리자로 둘러보기" },
  { path: "/no-such-page", text: "찾는 페이지가 없습니다." },
];

for (const screen of PUBLIC_SCREENS) {
  test(`오프라인: ${screen.path}`, async ({ page }) => {
    const external = blockExternal(page);
    const errors = collectPageErrors(page);
    if (screen.path === "/") await skipIntro(page);
    await page.goto(screen.path);
    await expect(page.locator("main").first()).toBeVisible();
    await expect(page.getByText(screen.text).first()).toBeVisible();
    await expectSettled(page);
    await expectNoAxeViolations(page, { ignoreContrast: screen.ignoreContrast });
    expect(external).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("오프라인: 인트로와 메인이 바깥 요청 없이 뜬다", async ({ page }) => {
  const external = blockExternal(page);
  await page.goto("/");
  const intro = page.getByRole("dialog", { name: "01 시작 화면" });
  await expect(intro).toBeVisible();
  await expect(intro).toHaveCSS("overflow-y", "auto", { timeout: 20_000 });
  await intro.getByRole("button", { name: "건너뛰기" }).click();
  await expect(intro).toHaveCount(0);
  await expect(page.getByRole("link", { name: "쇼핑몰 둘러보기" }).first()).toBeVisible();
  await expectSettled(page);
  await expectNoAxeViolations(page);
  expect(external).toEqual([]);
});

test("오프라인: 상담은 서버 없이 '연결할 수 없음' 안내와 데모 대화를 보이고 브라우저 봇이 답한다", async ({
  page,
}) => {
  const external = blockExternal(page);
  await page.goto("/consult");
  await expect(page.getByTestId("consult-status")).toContainText("연결할 수 없어");
  const log = page.getByRole("log", { name: "대화 내용" });
  await expect(log).toContainText("선물용 반지 추천해 주세요");
  await expect(log).toContainText("이런 상품은 어떠세요?");
  await page.getByLabel("메시지").fill("배송은 얼마나 걸려요?");
  await page.getByRole("button", { name: "보내기" }).click();
  await expect(log).toContainText("당일 출고");
  await expectSettled(page);
  await expectNoAxeViolations(page);
  expect(external).toEqual([]);
});

test("오프라인: 추천 결과", async ({ page }) => {
  const external = blockExternal(page);
  await page.goto("/recommend");
  await page.getByLabel("결혼식").check();
  await page.getByLabel("클래식").check();
  await page.getByRole("button", { name: "추천 받기" }).click();
  await expect(page.getByRole("heading", { name: /추천 결과 \d+개/ })).toBeVisible();
  await expectSettled(page);
  await expectNoAxeViolations(page);
  expect(external).toEqual([]);
});

test("오프라인: 영어 화면", async ({ page }) => {
  const external = blockExternal(page);
  await page.goto("/shop");
  await page.getByRole("button", { name: "언어: English" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  // 정적 데모의 영어판은 /en 아래에 있다.
  await expect(page).toHaveURL(/\/en\/shop$/);
  await page.goto("/en/consult");
  await expect(page.getByRole("log")).toContainText("Can you recommend a ring for a gift?");
  await expectSettled(page);
  expect(external).toEqual([]);
});

test("오프라인: 손님 데모 입장 → 장바구니 → 시험 결제 → 주문 상세·주문 목록", async ({ page }) => {
  const external = blockExternal(page);
  const errors = collectPageErrors(page);
  await page.goto("/shop/products/plain-band-4mm");
  await page.getByRole("button", { name: "장바구니 담기" }).click();
  await page.goto("/cart");
  await expect(page.getByText("플레인 밴드 4mm").first()).toBeVisible();
  await expectSettled(page);
  await expectNoAxeViolations(page);

  await demoLogin(page, "customer", "/checkout");
  await expect(page.getByRole("heading", { level: 1, name: "주문·결제" })).toBeVisible();
  await expectSettled(page);
  await expectNoAxeViolations(page);
  await page.getByText("계좌이체").click();
  await page.getByLabel("휴대폰 번호").fill("010-1234-5678");
  await page.getByLabel("우편번호").fill("04524");
  await page.getByLabel("주소").fill("서울특별시 중구 세종대로 110");
  await page.getByLabel("주문 내용을 확인했고 결제에 동의합니다.").check();
  await page.getByRole("button", { name: /결제하기/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "결제가 끝났습니다" })).toBeVisible();
  await expectSettled(page);
  await expectNoAxeViolations(page);

  await page.goto("/orders");
  await expect(page.getByRole("table")).toContainText("결제 완료");
  await expectSettled(page);
  await expectNoAxeViolations(page);
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});

test("오프라인: 관리자 데모 입장 → 대시보드·주문·상품", async ({ page }) => {
  const external = blockExternal(page);
  const errors = collectPageErrors(page);
  await demoLogin(page, "admin");
  await expect(page.getByText("30일 매출")).toBeVisible();
  await expectSettled(page);
  await expectNoAxeViolations(page);
  for (const [path, heading] of [
    ["/admin/orders", "주문"],
    ["/admin/products", "상품"],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toContainText(heading);
    await expect(page.getByRole("table").first()).toBeVisible();
    await expectSettled(page);
    await expectNoAxeViolations(page);
  }
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});
