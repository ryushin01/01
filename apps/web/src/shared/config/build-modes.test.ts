/**
 * 빌드 모드 규칙을 지키는지 저장소의 파일을 직접 읽어 검사하는 테스트.
 * 정적 데모는 서버 액션·요청을 읽는 라우트가 있으면 빌드가 실패한다. 그래서
 * 1) "use server" 파일과 서버에 기대는 클라이언트 모듈마다 같은 이름·같은 내보내기의 .demo 짝이 있는지
 * 2) 라우트 핸들러가 route.server.ts인지  3) next.config.ts가 모드별로 맞는 값을 내는지
 * 를 확인한다. 새 서버 액션을 만들고 짝을 빠뜨리면 이 테스트가 먼저 알려 준다.
 */
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * 공개 데모(정적 내보내기)와 서버 모드의 경계.
 * 정적 내보내기는 서버 액션·요청을 읽는 라우트가 하나라도 있으면 빌드가 실패한다
 * ("Server Actions are not supported with static export"). 그래서 서버 액션마다 같은 이름의
 * 브라우저 구현(*.demo.ts)을 두고, 빌드가 그것을 먼저 고르게 한다(next.config.ts).
 */
// src 폴더와 apps/web 폴더의 경로
const SRC = fileURLToPath(new URL("../..", import.meta.url));
const WEB = fileURLToPath(new URL("../../..", import.meta.url));

/**
 * src 아래의 모든 .ts·.tsx 파일
 */
function sourceFiles(): string[] {
  return readdirSync(SRC, { recursive: true, encoding: "utf8" }).filter(
    (file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file),
  );
}

// 파일 내용을 읽는 도우미와, 코드에서 내보낸 이름(export …)을 뽑는 도우미
const read = (file: string) => readFileSync(`${SRC}/${file}`, "utf8");
const exportedNames = (code: string) =>
  [...code.matchAll(/export (?:async )?(?:function|const) (\w+)/g)].map((match) => match[1]).sort();

/**
 * "use server"가 없지만 서버에 기대는 모듈. 자동으로 찾을 수 없으니 새로 만들면 여기에 더한다.
 * 짝이 빠져도 번들은 그대로 만들어져(서버용 모듈이 대신 들어감) 빠진 것을 알기 어려우므로 여기서 확인한다.
 */
const SERVER_BACKED_MODULES = ["shared/auth/client.ts"];

describe("서버 액션·서버에 기대는 모듈마다 정적 데모용 구현이 있다", () => {
  const actions = sourceFiles().filter((file) => /^"use server";/m.test(read(file)));

  test("서버 액션 파일을 찾는다", () => {
    expect(actions.length).toBeGreaterThanOrEqual(4);
  });

  for (const file of [...actions, ...SERVER_BACKED_MODULES]) {
    test(`${file} ↔ .demo`, () => {
      const demoFile = file.replace(/\.ts$/, ".demo.ts");
      const demo = read(demoFile);
      expect(demo).not.toContain('"use server"');
      expect(exportedNames(demo)).toEqual(expect.arrayContaining(exportedNames(read(file))));
    });
  }
});

test("요청을 읽는 라우트 핸들러는 route.server.ts(서버 모드에서만 라우트)로 둔다", () => {
  const routes = sourceFiles().filter((file) => /(^|\/)route\.tsx?$/.test(file));
  expect(routes).toEqual([]);
  expect(sourceFiles()).toContain("app/api/auth/[...all]/route.server.ts");
});

/** next.config.ts를 주어진 환경으로 따로 읽는다(설정은 읽을 때 환경 변수로 정해진다). */
/**
 * 환경 변수를 바꿔 가며 next.config.ts를 새로 불러온다(모드별 설정을 비교하려고).
 */
function configFor(env: Record<string, string>) {
  const script = `const { default: config } = await import("./next.config.ts");
console.log(JSON.stringify({
  output: config.output ?? null,
  basePath: config.basePath ?? null,
  resolveExtensions: config.turbopack?.resolveExtensions ?? null,
  pageExtensions: config.pageExtensions ?? null,
  hasHeaders: typeof config.headers === "function",
}));`;
  const result = Bun.spawnSync(["bun", "-e", script], {
    cwd: WEB,
    env: { ...process.env, ...env },
    stdout: "pipe",
    stderr: "pipe",
  });
  expect(result.exitCode).toBe(0);
  return JSON.parse(result.stdout.toString().trim().split("\n").at(-1) ?? "{}");
}

describe("next.config.ts 빌드 모드", () => {
  test("데모(기본): 정적 내보내기, .demo 파일 먼저, 헤더는 _headers로", () => {
    const config = configFor({ NEXT_PUBLIC_DEMO: "", DEMO_LOCALE: "" });
    expect(config.output).toBe("export");
    expect(config.basePath).toBeNull();
    expect(config.resolveExtensions.slice(0, 2)).toEqual([".demo.tsx", ".demo.ts"]);
    expect(config.hasHeaders).toBe(false);
  });

  test("데모 영어판은 /en 아래", () => {
    expect(configFor({ NEXT_PUBLIC_DEMO: "1", DEMO_LOCALE: "en" }).basePath).toBe("/en");
  });

  test("NEXT_PUBLIC_DEMO=0: 서버 빌드, route.server.ts를 라우트로, 보안 헤더는 Next가", () => {
    const config = configFor({ NEXT_PUBLIC_DEMO: "0" });
    expect(config.output).toBeNull();
    expect(config.resolveExtensions).toBeNull();
    expect(config.pageExtensions).toContain("server.ts");
    expect(config.hasHeaders).toBe(true);
  });
});
