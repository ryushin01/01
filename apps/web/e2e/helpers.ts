import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/**
 * axe(WCAG 2.2 AA) 위반이 없어야 한다. 3D 캔버스는 장식이라 뺀다.
 * ignoreContrast: 레퍼런스 색을 그대로 쓴 화면(이벤트 행성 지도)에서만 글자 대비 규칙을 끈다(사용자 지시).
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

/** 데모 손님·관리자로 들어간다. */
export async function demoLogin(page: Page, role: "customer" | "admin", next = "/shop") {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page
    .getByRole("button", { name: role === "admin" ? "관리자로 둘러보기" : "손님으로 둘러보기" })
    .click();
  await page.waitForURL(role === "admin" ? /\/admin/ : new RegExp(next.replace(/\//g, "\\/")));
}

/** 페이지 오류(하이드레이션 오류 포함)를 모은다. */
export function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  return errors;
}

/** 첫 방문 인트로(COURT ZERO)를 이미 본 상태로 시작한다(메인 화면만 검사할 때). */
export async function skipIntro(page: Page) {
  await page.addInitScript(() => sessionStorage.setItem("zero1-intro", "1"));
}
