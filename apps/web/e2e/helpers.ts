/**
 * E2E 테스트가 함께 쓰는 도우미.
 * E2E(End-to-End)는 진짜 브라우저(Playwright의 Chromium)로 사이트를 열어 사용자처럼 누르고 확인하는 테스트다.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/**
 * 접근성 자동 검사: axe가 WCAG 2.2 AA 위반을 찾지 못해야 한다. 3D 캔버스는 장식이라 뺀다.
 * ignoreContrast: 레퍼런스 색을 그대로 쓴 화면(이벤트 행성 지도)에서만 글자 대비 규칙을 끈다(사용자 지시).
 * 위반이 있으면 규칙 이름과 문제의 HTML 앞부분을 보여 줘 어디를 고칠지 알 수 있다.
 */
export async function expectNoAxeViolations(
  page: Page,
  options: { ignoreContrast?: boolean } = {},
) {
  const builder = new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .exclude("canvas");
  if (options.ignoreContrast) builder.disableRules(["color-contrast"]);
  const result = await builder.analyze();
  const summary = result.violations.map(
    (violation) =>
      `${violation.id}: ${violation.nodes
        .map((node) => node.html.slice(0, 160))
        .slice(0, 3)
        .join(" | ")}`,
  );
  expect(summary).toEqual([]);
}

/**
 * 로그인 화면에서 데모 입장 버튼을 눌러 손님 또는 관리자로 들어간다. next는 로그인 뒤 갈 주소.
 */
export async function demoLogin(page: Page, role: "customer" | "admin", next = "/shop") {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page
    .getByRole("button", { name: role === "admin" ? "관리자로 둘러보기" : "손님으로 둘러보기" })
    .click();
  await page.waitForURL(role === "admin" ? /\/admin/ : new RegExp(next.replace(/\//g, "\\/")));
}

/**
 * 페이지에서 난 자바스크립트 오류(하이드레이션 오류 포함)를 배열에 모은다. 테스트 끝에 "오류 0개"를 확인하는 데 쓴다.
 */
export function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  return errors;
}

/**
 * 첫 방문 인트로(COURT ZERO)를 이미 본 상태로 시작한다(메인 화면만 검사할 때).
 * addInitScript는 페이지의 스크립트보다 먼저 실행된다.
 */
export async function skipIntro(page: Page) {
  await page.addInitScript(() => sessionStorage.setItem("zero1-intro", "1"));
}
