/**
 * 지형 생성 테스트: 잡음이 늘 같은 값을 내는지(절차적 지형이 매번 같아야 한다)와 크레이터가 실제로 패였는지.
 */
import { expect, test } from "bun:test";
import { fbm, heightAt } from "./terrain";

test("잡음은 같은 입력에 같은 값을 낸다", () => {
  expect(fbm(1.5, 2.5)).toBe(fbm(1.5, 2.5));
  expect(fbm(1.5, 2.5)).toBeGreaterThan(0);
  expect(fbm(1.5, 2.5)).toBeLessThan(1);
});

test("크레이터 가운데는 바깥보다 낮다", () => {
  const crater = [{ x: 0, z: 0, radius: 3, depth: 1.5 }];
  expect(heightAt(0, 0, crater)).toBeLessThan(heightAt(0, 0, []));
});
