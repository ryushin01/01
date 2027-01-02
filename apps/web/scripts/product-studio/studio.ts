/**
 * 브라우저에서 도는 상품 사진 스튜디오. render.ts가 Playwright로 이 페이지를 열어
 * window.renderProduct(spec)를 상품마다 부르고, 돌려받은 WebP를 public/products에 저장한다.
 */
import type { RenderSpec } from "@01/catalog";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildModel } from "./models";

// 결과 그림 한 변(px)과 슈퍼샘플 배율(두 배로 그린 뒤 줄여 가장자리를 매끄럽게 한다)
const OUTPUT = 800;
const SUPERSAMPLE = 2;

// preserveDrawingBuffer: 그린 뒤에도 캔버스 내용을 남겨 그림으로 뽑을 수 있게 한다.
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true,
  alpha: true,
});
renderer.setPixelRatio(1);
renderer.setSize(OUTPUT * SUPERSAMPLE, OUTPUT * SUPERSAMPLE);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
document.body.appendChild(renderer.domElement);

// 환경 맵: 방 모양의 가상 조명(RoomEnvironment)을 금속·렌즈에 비치는 반사로 쓴다.
const pmrem = new THREE.PMREMGenerator(renderer);
const environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;

/** 스튜디오 배경: 가운데가 밝은 따뜻한 회색(상품 사진 배경지) */
function backdrop(): THREE.CanvasTexture {
  const element = document.createElement("canvas");
  element.width = 1024;
  element.height = 1024;
  const context = element.getContext("2d");
  if (!context) throw new Error("캔버스 없음");
  const gradient = context.createRadialGradient(512, 430, 60, 512, 512, 760);
  gradient.addColorStop(0, "#f4f2ee");
  gradient.addColorStop(1, "#d9d5ce");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 1024, 1024);
  const texture = new THREE.CanvasTexture(element);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
const background = backdrop();

/** 사진 벽에 쓸 한 장의 구도. 없으면 상품 상세에 쓰는 기본 구도로 그린다. */
export interface Shot {
  // 상품을 더 돌리는 각(라디안), 카메라 높이에 더하는 각, 가까이 가는 배율, 배경지 색(가운데·가장자리)
  turn: number;
  lift: number;
  zoom: number;
  // 바라보는 곳을 앞쪽 테두리로 옮기는 정도(반지름의 배수). 가운데가 빈 팔찌·목걸이를 가까이 찍을 때 쓴다.
  aim: number;
  // "clear"면 배경 없이 상품만 그린다.
  paper: [string, string] | "clear" | null;
}

function paperTexture([inner, outer]: [string, string]): THREE.CanvasTexture {
  const element = document.createElement("canvas");
  element.width = 256;
  element.height = 256;
  const context = element.getContext("2d");
  if (!context) throw new Error("캔버스 없음");
  const gradient = context.createRadialGradient(118, 96, 10, 128, 128, 190);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(1, outer);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(element);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * 렌더 값 하나를 그림(data URL)으로 만든다: 모형 만들기 → 조명·카메라 → 그리기 → 800px로 줄이기.
 */
function renderSpec(spec: RenderSpec, seed: number): string {
  drawSpec(spec, seed, null);
  return shrink(OUTPUT).toDataURL("image/webp", 0.86);
}

/** 렌더 캔버스에 한 장을 그린다. */
function drawSpec(spec: RenderSpec, seed: number, shot: Shot | null) {
  const scene = new THREE.Scene();
  const clear = shot?.paper === "clear";
  const paper = shot?.paper && shot.paper !== "clear" ? paperTexture(shot.paper) : null;
  scene.background = clear ? null : (paper ?? background);
  scene.environment = environment;
  // 원단은 반사를 줄여 짙은 색이 바래 보이지 않게 한다.
  scene.environmentIntensity = spec.kind === "suits" || spec.kind === "ties" ? 0.45 : 0.85;

  const { group, pose } = buildModel(spec, seed);
  const holder = new THREE.Group();
  holder.add(group);
  if (spec.kind === "suits" || spec.kind === "ties") holder.rotation.x = -Math.PI / 2;
  if (spec.kind === "sunglasses") {
    holder.rotation.y = -0.38;
    holder.rotation.x = 0.06;
  }
  if (shot) {
    const spin = new THREE.Group();
    spin.rotation.y = shot.turn;
    spin.add(holder);
    scene.add(spin);
  } else scene.add(holder);

  // 바닥에 닿게 내리고 가운데로 옮긴다.
  const box = new THREE.Box3().setFromObject(holder);
  const center = box.getCenter(new THREE.Vector3());
  holder.position.sub(new THREE.Vector3(center.x, box.min.y, center.z));
  const fitted = new THREE.Box3().setFromObject(holder);
  const sphere = fitted.getBoundingSphere(new THREE.Sphere());

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.ShadowMaterial({ opacity: pose === "flatlay" ? 0.22 : 0.3 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  if (!clear) scene.add(ground);

  // 조명: 왼쪽 위 앞에서 오는 주광(부드러운 그림자) + 반대쪽 보조광
  const key = new THREE.DirectionalLight("#ffffff", 2.2);
  const lightDistance = sphere.radius * 4;
  key.position.set(-lightDistance * 0.6, lightDistance, lightDistance * 0.7);
  key.target.position.copy(sphere.center);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 14;
  key.shadow.blurSamples = 24;
  key.shadow.bias = -0.0004;
  const shadowCamera = key.shadow.camera;
  shadowCamera.left = -sphere.radius * 1.6;
  shadowCamera.right = sphere.radius * 1.6;
  shadowCamera.top = sphere.radius * 1.6;
  shadowCamera.bottom = -sphere.radius * 1.6;
  shadowCamera.near = 0.1;
  shadowCamera.far = lightDistance * 4;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight("#fff4ea", 0.6);
  fill.position.set(lightDistance, lightDistance * 0.4, lightDistance * 0.3);
  scene.add(fill);
  scene.add(new THREE.HemisphereLight("#ffffff", "#d8d2c8", 0.35));

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 500);
  const elevation =
    pose === "flatlay"
      ? spec.kind === "suits" || spec.kind === "ties"
        ? 1.45
        : 1.05
      : spec.kind === "sunglasses"
        ? 0.32
        : 0.22;
  const margin = (spec.kind === "rings" ? 1.25 : 1.12) / (shot?.zoom ?? 1);
  const distance = (sphere.radius * margin) / Math.sin(THREE.MathUtils.degToRad(14));
  camera.position.set(
    sphere.center.x,
    sphere.center.y + Math.sin(elevation + (shot?.lift ?? 0)) * distance,
    sphere.center.z + Math.cos(elevation + (shot?.lift ?? 0)) * distance,
  );
  const aim = (shot?.aim ?? 0) * sphere.radius;
  camera.position.z += aim;
  camera.lookAt(sphere.center.x, sphere.center.y, sphere.center.z + aim);

  renderer.render(scene, camera);

  scene.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.geometry.dispose();
    }
  });
  paper?.dispose();
}

/** 크게 그린 것을 줄여 가장자리를 매끈하게 한 그림 */
function shrink(size: number): HTMLCanvasElement {
  const output = document.createElement("canvas");
  output.width = size;
  output.height = size;
  const context = output.getContext("2d");
  if (!context) throw new Error("캔버스 없음");
  context.imageSmoothingQuality = "high";
  context.drawImage(renderer.domElement, 0, 0, size, size);
  return output;
}

/** 배경 없는 상품 그림. 이벤트 장면에서 불꽃 앞에 세운다. */
function renderCutout(spec: RenderSpec, seed: number, shot: Omit<Shot, "paper">): string {
  renderer.setSize(1600, 1600);
  drawSpec(spec, seed, { ...shot, paper: "clear" });
  return shrink(900).toDataURL("image/webp", 0.86);
}

const sheets = new Map<string, { canvas: HTMLCanvasElement; tile: number; columns: number }>();

/** 사진 벽의 한 장을 그려 여러 장을 이어 붙인 큰 그림(sheet)의 제자리에 넣고, 크게 볼 그림을 돌려준다. */
function renderTile(
  spec: RenderSpec,
  seed: number,
  shot: Shot,
  places: { sheet: string; index: number; tile: number; columns: number; rows: number }[],
): string {
  renderer.setSize(1280, 1280);
  drawSpec(spec, seed, shot);
  for (const { sheet, index, tile, columns, rows } of places) {
    let made = sheets.get(sheet);
    if (!made) {
      const canvas = document.createElement("canvas");
      canvas.width = tile * columns;
      canvas.height = tile * rows;
      made = { canvas, tile, columns };
      sheets.set(sheet, made);
    }
    made.canvas
      .getContext("2d")
      ?.drawImage(shrink(tile), (index % columns) * tile, Math.floor(index / columns) * tile);
  }
  // 눌러서 크게 볼 때 쓰는 한 장
  return shrink(640).toDataURL("image/webp", 0.8);
}

declare global {
  interface Window {
    renderProduct: (spec: RenderSpec, seed: number) => string;
    renderTile: typeof renderTile;
    renderCutout: typeof renderCutout;
    sheetUrl: (sheet: string, quality: number) => string;
    studioReady: boolean;
  }
}

window.renderProduct = renderSpec;
window.renderTile = renderTile;
window.renderCutout = renderCutout;
window.sheetUrl = (sheet, quality) =>
  sheets.get(sheet)?.canvas.toDataURL("image/webp", quality) ?? "";
window.studioReady = true;
