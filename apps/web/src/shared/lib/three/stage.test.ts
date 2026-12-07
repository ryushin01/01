/**
 * three.js 무대 도우미 테스트: 3D 좌표를 캔버스 좌표로 바꾸는 계산(화면을 그리지 않고 수학만 확인한다).
 */
import { expect, test } from "bun:test";
import * as THREE from "three";
import { toCanvasPoint } from "./stage";

/**
 * 크기만 정해 둔 가짜 캔버스(happy-dom의 요소는 clientWidth가 0이라 값을 직접 넣는다)
 */
function canvasOf(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  Object.defineProperty(canvas, "clientWidth", { value: width });
  Object.defineProperty(canvas, "clientHeight", { value: height });
  return canvas;
}

/**
 * z축 위 z만큼 떨어진 곳에서 원점을 바라보는 카메라
 */
function cameraAt(z: number): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(40, 2, 0.1, 100);
  camera.position.set(0, 0, z);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  return camera;
}

test("카메라가 바라보는 점은 캔버스 한가운데에 놓인다", () => {
  const point = toCanvasPoint(new THREE.Vector3(0, 0, 0), cameraAt(10), canvasOf(800, 400));
  expect(point.x).toBeCloseTo(400);
  expect(point.y).toBeCloseTo(200);
  expect(point.inFront).toBe(true);
});

test("오른쪽 위의 점은 화면에서도 오른쪽 위(y는 작아진다)에 놓인다", () => {
  const point = toCanvasPoint(new THREE.Vector3(1, 1, 0), cameraAt(10), canvasOf(800, 400));
  expect(point.x).toBeGreaterThan(400);
  expect(point.y).toBeLessThan(200);
});

test("먼 평면 밖의 점은 앞에 있지 않다고 알려 준다", () => {
  const point = toCanvasPoint(new THREE.Vector3(0, 0, -500), cameraAt(10), canvasOf(800, 400));
  expect(point.inFront).toBe(false);
});
