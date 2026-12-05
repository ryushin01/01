import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3917);
/** 배포본을 검사할 때(예: E2E_BASE_URL=https://01-shop-ryushin01.pages.dev) 로컬 서버를 띄우지 않는다. */
const BASE_URL = process.env.E2E_BASE_URL;

/** CI가 빌드 결과(out/)를 아티팩트로 받아 왔으면 다시 빌드하지 않고 띄우기만 한다. */
const SKIP_BUILD = process.env.E2E_SKIP_BUILD === "1";
/** 시각 회귀 기준 이미지는 Linux CI에서 만든 것이라 Linux(또는 E2E_VISUAL=1)에서만 비교한다. */
const VISUAL = process.platform === "linux" || process.env.E2E_VISUAL === "1";

/**
 * E2E는 공개 데모와 같은 정적 빌드(out/, 브라우저 데모 DB + 시드)를 Cloudflare Pages처럼 띄워 돈다(scripts/serve-static.ts).
 * - chromium: 화면 흐름·접근성(axe)
 * - offline: localhost 밖 요청을 모두 끊고 모든 화면 축이 뜨는지
 * - visual-desktop·visual-mobile: 주요 화면 시각 회귀(toHaveScreenshot)
 * - perf: 3D 화면 Web Vitals·프레임
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  // CI는 실패하면 HTML 리포트·차이 이미지를 아티팩트로 올린다(워크플로).
  reporter: process.env.CI
    ? [["github"], ["list"], ["html", { open: "never", outputFolder: "playwright-report" }]]
    : "list",
  // 기준 이미지는 운영체제 이름 없이 저장한다(Linux CI 한 벌만 둠).
  snapshotPathTemplate: "{testDir}/__screenshots__/{projectName}/{arg}{ext}",
  timeout: 60_000,
  use: {
    baseURL: BASE_URL ?? `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    locale: "ko-KR",
    timezoneId: "Asia/Seoul",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
      testIgnore: /(offline|visual|perf)\.spec\.ts/,
    },
    { name: "offline", use: { ...devices["Desktop Chrome"] }, testMatch: /offline\.spec\.ts/ },
    ...(VISUAL
      ? [
          {
            name: "visual-desktop",
            use: { ...devices["Desktop Chrome"] },
            testMatch: /visual\.spec\.ts/,
          },
          { name: "visual-mobile", use: { ...devices["Pixel 7"] }, testMatch: /visual\.spec\.ts/ },
        ]
      : []),
    { name: "perf", use: { ...devices["Desktop Chrome"] }, testMatch: /perf\.spec\.ts/ },
  ],
  webServer: BASE_URL
    ? undefined
    : {
        command: SKIP_BUILD
          ? `bun run preview --port ${PORT}`
          : `bun run build && bun run preview --port ${PORT}`,
        url: `http://localhost:${PORT}/shop`,
        reuseExistingServer: !process.env.CI,
        timeout: 300_000,
        env: { NEXT_PUBLIC_DEMO: "1" },
      },
});
