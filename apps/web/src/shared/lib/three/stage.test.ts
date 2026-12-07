import { expect, test } from "bun:test";
import * as THREE from "three";
import { toCanvasPoint } from "./stage";

function canvasOf(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  Object.defineProperty(canvas, "clientWidth", { value: width });
  Object.defineProperty(canvas, "clientHeight", { value: height });
  return canvas;
}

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
