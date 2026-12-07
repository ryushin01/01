/**
 * 워크스페이스별 Bun test 커버리지(lcov)를 모아 기준과 비교하고 표로 보여 준다.
 * - 기준: scripts/coverage-thresholds.json — 로직 계층(화면 UI가 아닌 코드)은 80%, 전체는 지금 값 아래로 못 내려감
 * - CI에서는 표를 $GITHUB_STEP_SUMMARY에 쓴다.
 * 쓰는 법: bun scripts/coverage.ts [워크스페이스 경로…](없으면 전부)
 */
import { appendFileSync, existsSync, readFileSync, rmSync } from "node:fs";
import { relative, resolve } from "node:path";
import { z } from "zod";

const ROOT = resolve(import.meta.dir, "..");

// 기준 파일(coverage-thresholds.json)의 모양: 워크스페이스마다 로직 계층·전체의 줄·함수 커버리지 하한(%)
const thresholdSchema = z.object({
  logic: z.object({ lines: z.number(), functions: z.number() }),
  total: z.object({ lines: z.number(), functions: z.number() }),
});
const configSchema = z.record(z.string(), thresholdSchema);
const thresholds = configSchema.parse(
  JSON.parse(readFileSync(resolve(ROOT, "scripts/coverage-thresholds.json"), "utf8")),
);

/** 워크스페이스 → 테스트 인자와 "로직 계층" 판별 */
const WORKSPACES: Record<string, { args: string[]; isLogic: (file: string) => boolean }> = {
  "packages/catalog": { args: [], isLogic: () => true },
  "packages/consult": { args: [], isLogic: () => true },
  "apps/realtime": { args: [], isLogic: () => true },
  // 웹: ui/ 폴더와 .tsx(화면)를 뺀 모델·API·설정·DB·인증·lib가 로직 계층이다.
  "apps/web": {
    args: ["src"],
    isLogic: (file) => !file.includes("/ui/") && !file.endsWith(".tsx"),
  },
};

/**
 * 파일 하나의 커버리지: 전체 줄·함수 수와 실행된 수
 */
interface FileCoverage {
  file: string;
  lines: { found: number; hit: number };
  functions: { found: number; hit: number };
}

/**
 * lcov 형식(커버리지 도구들이 함께 쓰는 글자 형식)을 읽는다. SF는 파일, LF·LH는 줄 전체·실행된 줄, FNF·FNH는 함수.
 */
function parseLcov(text: string, workspace: string): FileCoverage[] {
  const files: FileCoverage[] = [];
  let current: FileCoverage | null = null;
  for (const line of text.split("\n")) {
    const [key, value = ""] = line.split(":", 2);
    if (key === "SF") {
      const file = relative(resolve(ROOT, workspace), resolve(ROOT, workspace, value));
      current = { file, lines: { found: 0, hit: 0 }, functions: { found: 0, hit: 0 } };
    } else if (current && key === "LF") current.lines.found = Number(value);
    else if (current && key === "LH") current.lines.hit = Number(value);
    else if (current && key === "FNF") current.functions.found = Number(value);
    else if (current && key === "FNH") current.functions.hit = Number(value);
    else if (current && key === "end_of_record") {
      files.push(current);
      current = null;
    }
  }
  // 이 워크스페이스의 src만 센다(다른 워크스페이스·테스트 도우미·테스트 파일 제외).
  return files.filter(
    (entry) =>
      entry.file.startsWith("src/") &&
      !entry.file.includes("/testing/") &&
      !/\.test\.tsx?$/.test(entry.file),
  );
}

/**
 * 여러 파일의 합계와 백분율
 */
function sum(files: FileCoverage[]) {
  const total = (pick: (entry: FileCoverage) => { found: number; hit: number }) => {
    const found = files.reduce((acc, entry) => acc + pick(entry).found, 0);
    const hit = files.reduce((acc, entry) => acc + pick(entry).hit, 0);
    return found === 0 ? 100 : Math.floor((hit / found) * 10000) / 100;
  };
  return { lines: total((entry) => entry.lines), functions: total((entry) => entry.functions) };
}

const requested = process.argv.slice(2);
const targets = requested.length ? requested : Object.keys(WORKSPACES);
const rows: string[] = [];
const failures: string[] = [];
let testsFailed = false;

// 워크스페이스마다: 커버리지와 함께 테스트를 돌리고 → lcov를 읽고 → 기준과 비교한다.
for (const workspace of targets) {
  const setup = WORKSPACES[workspace];
  const limit = thresholds[workspace];
  if (!setup || !limit) throw new Error(`알 수 없는 워크스페이스: ${workspace}`);
  const dir = resolve(ROOT, workspace);
  const coverageDir = resolve(dir, "coverage");
  rmSync(coverageDir, { recursive: true, force: true });
  const run = Bun.spawnSync(
    [
      "bun",
      "test",
      ...setup.args,
      "--coverage",
      "--coverage-reporter=lcov",
      `--coverage-dir=${coverageDir}`,
    ],
    { cwd: dir, stdout: "inherit", stderr: "inherit" },
  );
  if (run.exitCode !== 0) testsFailed = true;
  const lcovPath = resolve(coverageDir, "lcov.info");
  if (!existsSync(lcovPath)) {
    failures.push(`${workspace}: 커버리지 결과가 없습니다`);
    continue;
  }
  const files = parseLcov(readFileSync(lcovPath, "utf8"), workspace);
  const logic = sum(files.filter((entry) => setup.isLogic(entry.file)));
  const total = sum(files);
  const check = (name: string, actual: number, min: number) => {
    if (actual < min) failures.push(`${workspace} ${name}: ${actual}% < 기준 ${min}%`);
    return `${actual}% (기준 ${min}%)${actual < min ? " ❌" : ""}`;
  };
  rows.push(
    `| ${workspace} | ${check("로직 줄", logic.lines, limit.logic.lines)} | ${check(
      "로직 함수",
      logic.functions,
      limit.logic.functions,
    )} | ${check("전체 줄", total.lines, limit.total.lines)} | ${check(
      "전체 함수",
      total.functions,
      limit.total.functions,
    )} |`,
  );
}

const table = [
  "### 커버리지",
  "",
  "| 워크스페이스 | 로직 계층 줄 | 로직 계층 함수 | 전체 줄 | 전체 함수 |",
  "| --- | --- | --- | --- | --- |",
  ...rows,
  "",
  "로직 계층: 패키지·실시간 서버 전체, 웹은 `ui/`·`.tsx`를 뺀 모델·API·설정·DB·인증 코드. 전체는 테스트가 불러온 파일 기준.",
  "",
].join("\n");
console.log(`\n${table}`);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, table);

if (testsFailed) {
  console.error("테스트가 실패했습니다.");
  process.exit(1);
}
if (failures.length) {
  console.error(`커버리지 기준 미달:\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
