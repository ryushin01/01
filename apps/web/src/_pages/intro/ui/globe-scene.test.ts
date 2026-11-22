import { expect, test } from "bun:test";
import * as THREE from "three";
import { facingRotation, latLonToVector, nextAngle } from "./globe-scene";

test("서울을 정면으로 돌리면 화면 가운데(+Z)에 온다", () => {
  const rotation = facingRotation(37.5665, 126.978);
  const point = latLonToVector(37.5665, 126.978);
  point.applyEuler(new THREE.Euler(0, rotation.y, 0));
  point.applyEuler(new THREE.Euler(rotation.x, 0, 0));
  expect(point.x).toBeCloseTo(0, 5);
  expect(point.y).toBeCloseTo(0, 5);
  expect(point.z).toBeCloseTo(1, 5);
});

test("착륙할 때는 앞으로만 돌고 반 바퀴 이상 남긴다", () => {
  const next = nextAngle(5, 1);
  expect(next).toBeGreaterThan(5 + Math.PI * 0.6 - 0.0001);
  expect((next - 1) % (Math.PI * 2)).toBeCloseTo(0, 5);
});
