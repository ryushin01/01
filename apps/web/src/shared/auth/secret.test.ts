/**
 * 세션 서명 비밀값 규칙 테스트: 환경 변수 → 데모 공용 키 → 운영이면 오류 → 개발용 임시 키.
 */
import { describe, expect, test } from "bun:test";
import { resolveAuthSecret } from "./secret";

// 기본 조건. 테스트마다 일부만 바꾼다.
const base = { envSecret: undefined, demo: false, production: false, building: false };

describe("resolveAuthSecret", () => {
  test("환경 변수 값이 있으면 그 값을 쓴다", () => {
    const secret = "x".repeat(40);
    expect(resolveAuthSecret({ ...base, envSecret: secret, demo: true })).toBe(secret);
  });

  test("데모 모드는 서버 인스턴스가 달라도 같은 서명 키를 쓴다", () => {
    const first = resolveAuthSecret({ ...base, demo: true, production: true });
    const second = resolveAuthSecret({ ...base, demo: true, production: true });
    expect(first).toBe(second);
    expect(first.length).toBeGreaterThanOrEqual(32);
  });

  test("데모가 아닌 운영에서 비밀값이 없으면 오류로 멈춘다", () => {
    expect(() => resolveAuthSecret({ ...base, production: true })).toThrow("BETTER_AUTH_SECRET");
  });

  test("운영 빌드 단계에서는 오류로 멈추지 않는다", () => {
    expect(() => resolveAuthSecret({ ...base, production: true, building: true })).not.toThrow();
  });

  test("데모가 아닌 개발에서는 프로세스마다 새 값을 만든다", () => {
    expect(resolveAuthSecret(base)).not.toBe(resolveAuthSecret(base));
  });
});
