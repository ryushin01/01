/**
 * Lighthouse CI 결과(apps/web/.lighthouseci/lhr-*.json)를 점수 표로 보여 준다. CI에서는 $GITHUB_STEP_SUMMARY에도 쓴다.
 */
import { appendFileSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";

const DIR = resolve(import.meta.dir, "../apps/web/.lighthouseci");
// Lighthouse 결과 파일(JSON)에서 읽을 부분의 모양
const category = z.object({ score: z.number().nullable() });
const reportSchema = z.object({
  finalDisplayedUrl: z.string(),
  categories: z.object({
    performance: category,
    accessibility: category,
    "best-practices": category,
    seo: category,
  }),
  audits: z.object({
    "largest-contentful-paint": z.object({ numericValue: z.number().optional() }),
    "total-blocking-time": z.object({ numericValue: z.number().optional() }),
    "cumulative-layout-shift": z.object({ numericValue: z.number().optional() }),
  }),
});

// 점수는 0~1로 온다. 100점 만점으로 바꾸고 없으면 "-"
const score = (value: number | null) => (value === null ? "-" : String(Math.round(value * 100)));
// 결과 파일들을 읽어 화면별 점수 표의 줄로 만든다.
const rows = readdirSync(DIR)
  .filter((file) => /^lhr-.*\.json$/.test(file))
  .map((file) => reportSchema.parse(JSON.parse(readFileSync(resolve(DIR, file), "utf8"))))
  .map((report) => {
    const { categories: c, audits: a } = report;
    const path = new URL(report.finalDisplayedUrl).pathname;
    return `| ${path} | ${score(c.performance.score)} | ${score(c.accessibility.score)} | ${score(
      c["best-practices"].score,
    )} | ${score(c.seo.score)} | ${Math.round(a["largest-contentful-paint"].numericValue ?? 0)} | ${Math.round(
      a["total-blocking-time"].numericValue ?? 0,
    )} | ${(a["cumulative-layout-shift"].numericValue ?? 0).toFixed(3)} |`;
  })
  .sort();

// 결과가 하나도 없으면(수집 실패·아티팩트 누락) 판정이 빈 채로 통과하지 않게 멈춘다.
if (rows.length === 0) {
  console.error(`Lighthouse 결과가 없습니다: ${DIR}`);
  process.exit(1);
}

const table = [
  "### Lighthouse(데스크톱)",
  "",
  "| 화면 | 성능 | 접근성 | 권장사항 | SEO | LCP(ms) | TBT(ms) | CLS |",
  "| --- | --- | --- | --- | --- | --- | --- | --- |",
  ...rows,
  "",
].join("\n");
console.log(table);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, table);
