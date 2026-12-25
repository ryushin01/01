/**
 * CI와 같은 검사를 로컬에서 한 번에 돌린다. CI(.github/workflows/ci.yml)도 이 스크립트를 단계별로 부른다.
 *
 *   bun run check               모든 단계(static → build → e2e → perf)
 *   bun run check static        린트·서식·DB 마이그레이션 산출물·타입·단위 테스트(커버리지 기준 포함)
 *   bun run check build         데모 짝(*.demo.ts) + 웹 빌드 + 번들 크기(size-limit)
 *   bun run check e2e [프로젝트…] [--shard=1/2]  Playwright(기본: chromium·offline, Linux면 시각 회귀까지)
 *   bun run check perf          3D Web Vitals·프레임(vitals) + Lighthouse CI(lighthouse [경로…] [--runs=N], 파일로만 저장)
 *                               CI는 lighthouse-collect(화면·회차별 병렬) → lighthouse-assert(한 번에 판정)로 나눠 부른다.
 *   bun run check affected      바뀐 워크스페이스를 JSON으로 출력(CI가 잡을 건너뛸지 정함)
 *
 * 워크스페이스별로 바뀐 것만 검사한다: 기준(CHECK_BASE, 기본 origin/main)과의 차이로 고르며,
 * 루트 설정·잠금 파일·스크립트·워크플로가 바뀌었거나 CHECK_ALL=1이면 전부 검사한다.
 * build는 서버 모드(NEXT_PUBLIC_DEMO=0)가 그대로 빌드되는지 본 뒤 공개 데모(정적, out/)를 빌드한다.
 * e2e·perf는 이미 빌드된 out/이 있으면(E2E_SKIP_BUILD=1) 다시 빌드하지 않는다.
 */
import { appendFileSync, existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";

// 저장소 맨 위 폴더와 웹 앱 폴더. import.meta.dir은 이 파일이 있는 폴더다.
const ROOT = resolve(import.meta.dir, "..");
const WEB = resolve(ROOT, "apps/web");

// 검사 단위가 되는 워크스페이스(패키지·앱)
const WORKSPACES = ["packages/catalog", "packages/consult", "apps/realtime", "apps/web"] as const;
type Workspace = (typeof WORKSPACES)[number];

/** 이 워크스페이스가 바뀌면 함께 검사할 워크스페이스(의존하는 쪽) */
const DEPENDENTS: Record<Workspace, Workspace[]> = {
  "packages/catalog": ["apps/web", "apps/realtime"],
  "packages/consult": ["apps/web", "apps/realtime"],
  "apps/realtime": [],
  "apps/web": [],
};

/** 여기가 바뀌면 전부 검사한다. */
const GLOBAL_FILES = [
  /^package\.json$/,
  /^bun\.lock$/,
  /^tsconfig\.base\.json$/,
  /^biome\.json$/,
  /^scripts\//,
  /^\.github\//,
];

/**
 * 명령을 실행하고 출력은 그대로 터미널에 흘려보낸다. 실패하면 어떤 명령이 실패했는지 알리고 같은 종료 코드로 끝낸다.
 * (종료 코드가 0이 아니면 CI가 그 단계를 실패로 표시한다.)
 */
function run(command: string[], cwd = ROOT, env: Record<string, string> = {}): void {
  console.log(
    `\n▶ ${command.join(" ")}${cwd === ROOT ? "" : `  (${cwd.replace(`${ROOT}/`, "")})`}`,
  );
  const result = Bun.spawnSync(command, {
    cwd,
    env: { ...process.env, ...env },
    stdout: "inherit",
    stderr: "inherit",
  });
  if (result.exitCode !== 0) {
    console.error(`✖ 실패: ${command.join(" ")}`);
    process.exit(result.exitCode ?? 1);
  }
}

/**
 * git 명령의 출력 줄들을 배열로 준다. 실패하면 빈 배열.
 */
function git(args: string[]): string[] {
  const result = Bun.spawnSync(["git", ...args], { cwd: ROOT, stdout: "pipe", stderr: "ignore" });
  if (result.exitCode !== 0) return [];
  return result.stdout.toString().split("\n").filter(Boolean);
}

/** 바뀐 워크스페이스. 판단할 수 없으면 전부. */
function affectedWorkspaces(changed: string[] | null): Workspace[] {
  if (changed === null) return [...WORKSPACES];
  if (changed.some((file) => GLOBAL_FILES.some((pattern) => pattern.test(file)))) {
    return [...WORKSPACES];
  }
  const hit = new Set<Workspace>();
  for (const workspace of WORKSPACES) {
    if (changed.some((file) => file.startsWith(`${workspace}/`))) {
      hit.add(workspace);
      for (const dependent of DEPENDENTS[workspace]) hit.add(dependent);
    }
  }
  return WORKSPACES.filter((workspace) => hit.has(workspace));
}

/**
 * 기준(기본 origin/main)과 비교해 바뀐 파일 목록. 기준을 알 수 없으면 null(= 전부 검사).
 */
function changedFiles(): string[] | null {
  if (process.env.CHECK_ALL === "1") return null;
  const base = process.env.CHECK_BASE ?? "origin/main";
  const mergeBase = git(["merge-base", "HEAD", base])[0];
  if (!mergeBase) return null;
  const files = new Set([
    ...git(["diff", "--name-only", `${mergeBase}...HEAD`]),
    // 로컬에서는 아직 커밋하지 않은 변경도 넣는다.
    ...git(["diff", "--name-only", "HEAD"]),
    ...git(["ls-files", "--others", "--exclude-standard"]),
  ]);
  return [...files];
}

// 워크스페이스 폴더 → package.json의 이름(`bun run --filter <이름>`에 쓴다)
const PACKAGE_NAMES: Record<Workspace, string> = {
  "packages/catalog": "@01/catalog",
  "packages/consult": "@01/consult",
  "apps/realtime": "@01/realtime",
  "apps/web": "@01/web",
};

/**
 * db:generate가 만드는 파일(drizzle/ 전체와 migrations.gen.ts)의 경로 → 내용
 */
function migrationFiles(): Map<string, string> {
  const paths = readdirSync(resolve(WEB, "drizzle"), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => resolve(entry.parentPath, entry.name));
  const embedded = resolve(WEB, "src/shared/db/migrations.gen.ts");
  if (existsSync(embedded)) paths.push(embedded);
  return new Map(paths.map((path) => [path.replace(`${ROOT}/`, ""), readFileSync(path, "utf8")]));
}

/**
 * 스키마(schema.ts)와 마이그레이션 산출물이 맞는지 본다: db:generate를 돌려 파일이 달라지면 실패.
 * git diff 대신 실행 앞뒤를 견준다. 새로 생긴 SQL도 잡고, 아직 커밋하지 않은 정상 산출물은 통과시키려는 것.
 */
function checkMigrations(): void {
  console.log("\n▶ bun run db:generate  (apps/web, 산출물이 스키마와 맞는지 확인)");
  const before = migrationFiles();
  // 입력을 막고 출력을 파이프로 받아, drizzle-kit이 되물을 일이 생겨도 기다리지 않고 끝나게 한다.
  const result = Bun.spawnSync(["bun", "run", "db:generate"], {
    cwd: WEB,
    stdin: "ignore",
    stdout: "pipe",
    stderr: "pipe",
  });
  const output = `${result.stdout}${result.stderr}`;
  console.log(output);
  const after = migrationFiles();
  const changed = [...new Set([...before.keys(), ...after.keys()])].filter(
    (path) => before.get(path) !== after.get(path),
  );
  // drizzle-kit은 되묻지 못해 멈춘 때(열 이름 변경 등)에도 종료 코드 0으로 끝난다. "바뀐 것 없음"이라는 출력까지 봐야 한다.
  const upToDate = result.exitCode === 0 && output.includes("No schema changes");
  if (upToDate && changed.length === 0) return;

  console.error("✖ 실패: DB 스키마와 마이그레이션 산출물이 맞지 않습니다.");
  if (changed.length) {
    console.error(`달라진 파일:\n${changed.map((path) => `  - ${path}`).join("\n")}`);
  } else {
    console.error("db:generate가 끝까지 돌지 못했습니다(위 출력 확인).");
  }
  console.error(
    "고치기: 터미널에서 `bun run --filter @01/web db:generate`를 돌리고 apps/web/drizzle/과 migrations.gen.ts를 스키마와 함께 커밋하세요." +
      "\n되묻는 변경(열 이름 바꾸기 등)이면 apps/web 폴더에서 `bun run db:generate`로 돌려 답합니다.",
  );
  process.exit(1);
}

/**
 * static 단계: 린트 · 서식 · CSS 린트 · FSD 구조 · DB 마이그레이션 산출물 · 타입 · 단위 테스트(커버리지 기준 포함)
 */
function staticStage(affected: Workspace[]) {
  run(["bunx", "biome", "lint", "."]);
  run(["bunx", "biome", "format", "."]);
  run(["bun", "run", "lint:css"]);
  if (affected.includes("apps/web")) {
    run(["bun", "run", "lint:fsd"], WEB);
    checkMigrations();
  }
  run(["bunx", "tsc", "--noEmit", "-p", "scripts"]);
  for (const workspace of affected) {
    run(["bun", "run", "--filter", PACKAGE_NAMES[workspace], "typecheck"]);
  }
  if (affected.length) run(["bun", "scripts/coverage.ts", ...affected]);
}

/**
 * build 단계: 데모 짝(*.demo.ts)이 다 있는지, 서버 모드가 그대로 빌드되는지 본 뒤 공개 데모(정적)를 빌드하고 번들 크기를 잰다.
 */
function buildStage() {
  // 짝이 없어도 번들은 만들어지는 모듈(인증 클라이언트)이 있어, 빌드에만 기대지 않고 먼저 시험으로 확인한다.
  run(["bun", "test", "src/shared/config/build-modes.test.ts"], WEB);
  run(["bun", "run", "build"], WEB, { NEXT_PUBLIC_DEMO: "0" });
  run(["bun", "run", "build"], WEB, { NEXT_PUBLIC_DEMO: "1" });
  run(["bunx", "size-limit"], WEB);
}

/** 프로젝트 이름과 "--"로 시작하는 Playwright 옵션(예: --shard=1/2)을 함께 받는다. */
function e2eStage(argsIn: string[]) {
  const options = argsIn.filter((arg) => arg.startsWith("--"));
  const projects = argsIn.filter((arg) => !arg.startsWith("--"));
  const args = [...projects.flatMap((project) => ["--project", project]), ...options];
  run(["bunx", "playwright", "test", ...args], WEB, {
    E2E_SKIP_BUILD: existsSync(resolve(WEB, "out/index.html")) ? "1" : "0",
  });
}

/**
 * Lighthouse CI 수집. 경로를 주면 그 화면만, --runs=N이면 그 횟수만큼 잰다.
 * CI는 화면(3D 화면은 회차까지)마다 잡을 나눠 병렬로 모은 뒤 lighthouse-assert 잡이 한 번에 판정한다.
 */
function lighthouseCollect(argsIn: string[]) {
  rmSync(resolve(WEB, ".lighthouseci"), { recursive: true, force: true });
  const runs = argsIn.find((arg) => arg.startsWith("--runs="));
  const urls = argsIn
    .filter((arg) => !arg.startsWith("--"))
    .map((path) => `--url=http://localhost:3931${path}`);
  run(
    ["bunx", "lhci", "collect", ...urls, ...(runs ? [`--numberOfRuns=${runs.slice(7)}`] : [])],
    WEB,
  );
}

/** 모은 결과를 파일로 저장(외부 업로드 없음) → 점수 표 → 기준 확인. 기준을 못 맞춰도 표는 남긴다. */
function lighthouseAssert() {
  run(["bunx", "lhci", "upload"], WEB);
  run(["bun", "scripts/lighthouse-summary.ts"]);
  run(["bunx", "lhci", "assert"], WEB);
}

// 명령줄의 첫 인자가 단계 이름(없으면 all), 나머지는 그 단계의 옵션
const [stage = "all", ...rest] = process.argv.slice(2);
const affected = affectedWorkspaces(changedFiles());
const webAffected = affected.includes("apps/web");
const defaultProjects = [
  "chromium",
  "offline",
  ...(process.platform === "linux" ? ["visual-desktop", "visual-mobile"] : []),
];

console.log(
  `검사할 워크스페이스: ${affected.length ? affected.join(", ") : "(없음, 린트·서식만)"}`,
);

// 단계 이름에 따라 실행한다. 웹이 바뀌지 않았으면 빌드 뒤의 단계는 건너뛴다.
switch (stage) {
  case "affected":
    console.log(JSON.stringify({ workspaces: affected, web: webAffected }));
    if (process.env.GITHUB_OUTPUT)
      appendFileSync(process.env.GITHUB_OUTPUT, `web=${webAffected}\n`);
    break;
  case "static":
    staticStage(affected);
    break;
  case "build":
    if (webAffected) buildStage();
    break;
  case "e2e":
    if (webAffected) e2eStage(rest.length ? rest : defaultProjects);
    break;
  case "vitals":
    if (webAffected) e2eStage(["perf"]);
    break;
  case "lighthouse":
    if (webAffected) {
      lighthouseCollect(rest);
      lighthouseAssert();
    }
    break;
  case "lighthouse-collect":
    if (webAffected) lighthouseCollect(rest);
    break;
  case "lighthouse-assert":
    if (webAffected) lighthouseAssert();
    break;
  case "perf":
    if (webAffected) {
      e2eStage(["perf"]);
      lighthouseCollect(rest);
      lighthouseAssert();
    }
    break;
  case "all":
    staticStage(affected);
    if (webAffected) {
      buildStage();
      e2eStage(defaultProjects);
      e2eStage(["perf"]);
      lighthouseCollect([]);
      lighthouseAssert();
    }
    break;
  default:
    console.error(`알 수 없는 단계: ${stage}`);
    process.exit(1);
}
