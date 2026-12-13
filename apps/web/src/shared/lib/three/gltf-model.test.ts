/**
 * glTF 모델 붙이기 테스트: 넣은 모델이 기본 행성 자리·크기에 맞춰 보이고, 없거나 망가지면 기본 행성이 그대로 남는지 확인한다.
 */
import { expect, test } from "bun:test";
import * as THREE from "three";
import { attachModel, fitModel } from "./gltf-model";

/** 기본 표현(구) 하나를 장면에 둔다. */
function stage() {
  const scene = new THREE.Scene();
  const target = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
  scene.add(target);
  return { scene, target };
}

/** 원점에서 떨어진 곳에 놓인, 아주 큰 상자 모델(실제로 받아 오는 모델처럼 크기·위치가 제각각) */
function oddModel() {
  const group = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshStandardMaterial());
  box.position.set(100, -50, 7);
  group.add(box);
  return group;
}

test("모델을 원점 가운데로 옮기고 경계 구 반지름을 맞춘다", () => {
  const model = fitModel(oddModel(), 1.6);
  const sphere = new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere());
  expect(sphere.center.length()).toBeLessThan(1e-6);
  expect(sphere.radius).toBeCloseTo(1.6, 5);
});

test("모델을 불러오면 기본 행성 대신 보이고 조명을 더한다", async () => {
  const { scene, target } = stage();
  await attachModel({
    target,
    scene,
    url: "/3d/shop-planet.glb",
    radius: 1,
    load: async () => oddModel(),
  }).ready;
  // 기본 행성의 재질만 숨겨, 자식인 모델은 행성의 회전·크기·위치 움직임을 그대로 따른다.
  expect(target.material.visible).toBe(false);
  expect(target.children).toHaveLength(1);
  const lights: THREE.Light[] = [];
  scene.traverse((object) => {
    if (object instanceof THREE.Light) lights.push(object);
  });
  expect(lights.length).toBeGreaterThan(0);
});

test("모델이 망가져 불러오지 못하면 기본 행성을 그대로 둔다", async () => {
  const { scene, target } = stage();
  const warn = console.warn;
  console.warn = () => {};
  try {
    await attachModel({
      target,
      scene,
      url: "/3d/broken.glb",
      radius: 1,
      load: async () => {
        throw new Error("Unexpected token");
      },
    }).ready;
  } finally {
    console.warn = warn;
  }
  expect(target.material.visible).toBe(true);
  expect(target.children).toHaveLength(0);
});

test("주소가 없으면 아무것도 불러오지 않는다", async () => {
  const { scene, target } = stage();
  let called = false;
  await attachModel({
    target,
    scene,
    url: undefined,
    radius: 1,
    load: async () => {
      called = true;
      return oddModel();
    },
  }).ready;
  expect(called).toBe(false);
  expect(target.material.visible).toBe(true);
});

test("다 불러오기 전에 화면을 떠나면 붙이지 않는다", async () => {
  const { scene, target } = stage();
  const handle = attachModel({
    target,
    scene,
    url: "/3d/shop-planet.glb",
    radius: 1,
    load: async () => oddModel(),
  });
  handle.cancel();
  await handle.ready;
  expect(target.children).toHaveLength(0);
  expect(target.material.visible).toBe(true);
});
