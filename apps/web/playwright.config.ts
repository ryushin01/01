import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3917);

/**
 * E2E는 데모 모드 프로덕션 빌드에서 돈다(메모리 PGlite + 시드).
 * - chromium: 화면 흐름·접근성(axe)
 * - offline: localhost 밖 요청을 모두 끊고 모든 화면 축이 뜨는지
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  timeout: 60_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    locale: "ko-KR",
    timezoneId: "Asia/Seoul",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] }, testIgnore: /offline\.spec\.ts/ },
    { name: "offline", use: { ...devices["Desktop Chrome"] }, testMatch: /offline\.spec\.ts/ },
  ],
  webServer: {
    command: `bun run build && bun run start --port ${PORT}`,
    url: `http://localhost:${PORT}/shop`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
    env: { NEXT_PUBLIC_DEMO: "1" },
  },
});
