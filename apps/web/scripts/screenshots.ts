/**
 * README "핵심 화면"의 스크린샷을 다시 찍는다(docs/images/*.png, 1440×900).
 *
 *   bun run build                                   # 정적 데모(out/)
 *   bun run --filter @01/web preview --port 3920    # 다른 터미널에서 띄워 두고
 *   bun run --filter @01/web screenshots            # 기본 주소 http://localhost:3920
 *   bun run --filter @01/web screenshots https://01-shop-ryushin01.pages.dev   # 배포본으로 찍을 때
 *
 * 시각 회귀 기준 이미지(e2e/__screenshots__)와는 다른 것이다. 그쪽은 Linux CI에서만 만든다.
 */
import path from "node:path";
import { chromium, type Page } from "@playwright/test";

const BASE = (process.argv[2] ?? "http://localhost:3920").replace(/\/$/, "");
const OUT = path.resolve(import.meta.dir, "../../../docs/images");

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  locale: "ko-KR",
  timezoneId: "Asia/Seoul",
});

/** 화면 하나를 연다. 메인이 아닌 화면은 인트로를 이미 본 것으로 둔다. */
async function open(route: string, { intro = false } = {}): Promise<Page> {
  const page = await context.newPage();
  if (!intro) await page.addInitScript(() => sessionStorage.setItem("zero1-intro", "1"));
  await page.goto(`${BASE}${route}`);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  return page;
}

async function shot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log(`docs/images/${name}.png`);
  await page.close();
}

// 인트로(첫 방문): 원이 다 그려지고 START가 나온 때
{
  const page = await open("/", { intro: true });
  await page.getByRole("button", { name: "START" }).waitFor();
  await page.waitForTimeout(2600);
  await shot(page, "intro");
}

// 메인: 히어로 등장 연출이 끝나고 상담 창의 대화가 나온 때
{
  const page = await open("/");
  await page.waitForTimeout(6500);
  await shot(page, "home");
}

// 쇼핑몰 첫 화면(행성과 HUD 패널)
{
  const page = await open("/shop");
  await page.waitForTimeout(2500);
  await shot(page, "shop-hero");
}

// 쇼핑몰 지도: 반지 구역을 고른 상태
{
  const page = await open("/shop");
  await page.locator("#planet-map").scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  await page.locator("#planet-map").getByRole("button", { name: "반지" }).click();
  await page.waitForTimeout(2500);
  await page.evaluate(() => {
    const map = document.getElementById("planet-map");
    if (map) window.scrollTo({ top: map.getBoundingClientRect().top + window.scrollY - 80 });
  });
  await page.waitForTimeout(600);
  await shot(page, "shop-map");
}

// 이벤트 첫 화면
{
  const page = await open("/event");
  await page.waitForTimeout(2500);
  await shot(page, "event-intro");
}

// 이벤트 행성 지도: 스크롤해 지도를 열고 행성 하나에 올린 상태
{
  const page = await open("/event");
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.scrollTo({ top: window.innerHeight * 1.25 }));
  await page.waitForTimeout(2500);
  await page.getByRole("link", { name: /슈트/ }).first().hover();
  await page.waitForTimeout(1500);
  await shot(page, "event-map");
}

// 카테고리 할인 목록
{
  const page = await open("/event/ties");
  await page.waitForTimeout(1200);
  await shot(page, "event-deals");
}

// 상품 상세(선글라스: 가상 착용 버튼이 보인다)
{
  const page = await open("/shop/products/nebula-cat-ivory");
  await page.waitForTimeout(1200);
  await shot(page, "product");
}

// 손님으로 들어가 장바구니에 담고 주문서까지
{
  const page = await open("/login?next=%2Fshop");
  await page.getByRole("button", { name: "손님으로 둘러보기" }).click();
  await page.waitForURL(/\/shop/);
  await page.goto(`${BASE}/shop/products/meridian-navy-suit`);
  await page.getByRole("button", { name: "장바구니 담기" }).click();
  await page.goto(`${BASE}/checkout`);
  await page.getByRole("button", { name: /결제하기/ }).waitFor();
  await page.waitForTimeout(800);
  await shot(page, "checkout");
}

// 상담: 결혼식 하객 질문에 봇이 추천 상품으로 답한 상태
{
  const page = await open("/consult");
  await page.getByRole("button", { name: "결혼식 하객 룩 추천" }).click();
  await page.waitForTimeout(3500);
  await shot(page, "consult");
}

// 추천: 자리·스타일을 고르고 결과가 나온 상태
{
  const page = await open("/recommend");
  await page.getByLabel("결혼식").check();
  await page.getByLabel("클래식").check();
  await page.getByRole("button", { name: "추천 받기" }).click();
  const results = page.getByRole("heading", { name: /추천 결과/ });
  await results.waitFor();
  // 고른 조건과 결과가 한 화면에 보이게 결과 제목이 화면 가운데쯤 오도록 내린다.
  await results.evaluate((heading) => {
    window.scrollTo({ top: heading.getBoundingClientRect().top + window.scrollY - 330 });
  });
  await page.waitForTimeout(1500);
  await shot(page, "recommend");
}

// 관리 대시보드(데모 관리자). 위에서 손님으로 들어가 있으므로 데모 데이터를 지워 로그아웃 상태로 만든 뒤 들어간다.
{
  const page = await open("/login");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole("button", { name: "관리자로 둘러보기" }).click();
  await page.waitForURL(/\/admin/);
  await page.waitForTimeout(2500);
  await shot(page, "admin");
}

await browser.close();
