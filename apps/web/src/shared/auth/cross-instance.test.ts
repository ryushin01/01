import { describe, expect, test } from "bun:test";
import { fileURLToPath } from "node:url";

/** 서버리스 인스턴스 둘을 흉내 내(메모리 DB가 따로) 한 인스턴스가 낸 세션 쿠키를 다른 인스턴스가 인정하는지 본다. */
function run(): { sameKey: string | null; differentKey: string | null } {
  const script = fileURLToPath(new URL("./cross-instance.script.ts", import.meta.url));
  const result = Bun.spawnSync(["bun", "run", script], { stdout: "pipe", stderr: "pipe" });
  expect(result.exitCode).toBe(0);
  const lastLine = result.stdout.toString().trim().split("\n").at(-1) ?? "";
  return JSON.parse(lastLine);
}

describe("서버 인스턴스가 달라도 로그인이 유지된다", () => {
  const result = run();

  test("같은 데모 서명 키를 쓰면 다른 인스턴스가 세션 쿠키를 인정한다", () => {
    expect(result.sameKey).toBe("guest@example.com");
  });

  test("서명 키가 다르면 다른 인스턴스는 세션을 인정하지 않는다(문제의 원인)", () => {
    expect(result.differentKey).toBeNull();
  });
});
