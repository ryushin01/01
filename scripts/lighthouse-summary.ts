/**
 * Lighthouse CI 결과(apps/web/.lighthouseci/lhr-*.json)를 점수 표로 보여 준다. CI에서는 $GITHUB_STEP_SUMMARY에도 쓴다.
 */
import { appendFileSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";

const DIR = resolve(import.meta.dir, "../apps/web/.lighthouseci");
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

const score = (value: number | null) => (value === null ? "-" : String(Math.round(value * 100)));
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
