/**
 * 성능 E2E: 3D 화면과 메인의 Web Vitals(LCP·CLS)와 초당 프레임 수를 재서 기준(e2e/perf-budgets.json)과 비교한다.
 * - LCP: 가장 큰 내용이 그려지기까지 걸린 시간. CLS: 화면이 그려지는 동안 요소가 밀린 정도.
 * - 기준은 CI(ubuntu-latest)의 소프트웨어 WebGL에서 잰 값에 맞췄다. 소프트웨어 WebGL의 프레임 수는 실행마다
 *   크게 흔들려(예: /shop 3~6.5) 잰 값 가운데 가장 낮은 쪽 아래로 둔다.
 * - CI에서는 잰 값을 실행 요약($GITHUB_STEP_SUMMARY) 표에 더한다.
 */
import { appendFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";
import { z } from "zod";

// 기준 파일의 모양(주소 → LCP·CLS 상한, 프레임 하한)과 페이지에서 잰 값의 모양. JSON도 바깥 입력이라 zod로 확인한다.
const budgetSchema = z.record(
  z.string(),
  z.object({ lcpMs: z.number(), cls: z.number(), minFps: z.number() }),
);
const budgets = budgetSchema.parse(
  JSON.parse(readFileSync(resolve(import.meta.dirname, "perf-budgets.json"), "utf8")),
);

const measuredSchema = z.object({ lcp: z.number(), cls: z.number(), fps: z.number() });

test.beforeAll(() => {
  if (!process.env.GITHUB_STEP_SUMMARY) return;
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    "### 3D 화면 성능(LCP ms · CLS · 초당 프레임)\n\n| 화면 | LCP | CLS | FPS |\n| --- | --- | --- | --- |\n",
  );
});

for (const [path, budget] of Object.entries(budgets)) {
  test(`성능: ${path}`, async ({ page }) => {
    // 측정 도구를 페이지보다 먼저 심는다(버퍼된 항목까지 받음).
    await page.addInitScript(() => {
      // 잰 값은 문자열로 <html data-*>에 둔다(전역 객체에 타입 없는 값을 붙이지 않으려고).
      let cls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          document.documentElement.dataset.perfLcp = String(entry.startTime);
        }
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if ("value" in entry && "hadRecentInput" in entry && entry.hadRecentInput === false) {
            cls += Number(entry.value);
            document.documentElement.dataset.perfCls = String(cls);
          }
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto(path, { waitUntil: "load" });
    // 메인(/)은 인트로가 떠 있는 동안을 잰다(소프트웨어 WebGL에서는 3D 대신 그림이 뜬다).
    if (path === "/")
      await expect(page.getByRole("dialog", { name: "01 시작 화면" })).toBeVisible();
    else await expect(page.locator("canvas").first()).toBeAttached();
    const raw = await page.evaluate(async () => {
      const frames = await new Promise<number>((done) => {
        let count = 0;
        const start = performance.now();
        const tick = (now: number) => {
          count += 1;
          if (now - start < 3000) requestAnimationFrame(tick);
          else done((count * 1000) / (now - start));
        };
        requestAnimationFrame(tick);
      });
      const { perfLcp = "0", perfCls = "0" } = document.documentElement.dataset;
      return { lcp: Number(perfLcp), cls: Number(perfCls), fps: frames };
    });
    const measured = measuredSchema.parse(raw);
    const line = `| ${path} | ${Math.round(measured.lcp)} (≤ ${budget.lcpMs}) | ${measured.cls.toFixed(3)} (≤ ${budget.cls}) | ${measured.fps.toFixed(1)} (≥ ${budget.minFps}) |\n`;
    console.log(`성능 ${line}`);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, line);
    expect(measured.lcp).toBeLessThanOrEqual(budget.lcpMs);
    expect(measured.cls).toBeLessThanOrEqual(budget.cls);
    expect(measured.fps).toBeGreaterThanOrEqual(budget.minFps);
  });
}
