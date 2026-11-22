/**
 * 브라우저에서 도는 상품 사진 스튜디오. render.ts가 Playwright로 이 페이지를 열어
 * window.renderProduct(spec)를 상품마다 부르고, 돌려받은 WebP를 public/products에 저장한다.
 */
import type { RenderSpec } from "@01/catalog";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildModel } from "./models";

const OUTPUT = 800;
const SUPERSAMPLE = 2;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(OUTPUT * SUPERSAMPLE, OUTPUT * SUPERSAMPLE);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
document.body.appendChild(renderer.domElement);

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

function renderSpec(spec: RenderSpec, seed: number): string {
  const scene = new THREE.Scene();
  scene.background = background;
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
  scene.add(holder);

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
  scene.add(ground);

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
  const margin = spec.kind === "rings" ? 1.25 : 1.12;
  const distance = (sphere.radius * margin) / Math.sin(THREE.MathUtils.degToRad(14));
  camera.position.set(
    sphere.center.x,
    sphere.center.y + Math.sin(elevation) * distance,
    sphere.center.z + Math.cos(elevation) * distance,
  );
  camera.lookAt(sphere.center);

  renderer.render(scene, camera);

  // 2배로 그린 것을 줄여 가장자리를 매끈하게 한다.
  const output = document.createElement("canvas");
  output.width = OUTPUT;
  output.height = OUTPUT;
  const context = output.getContext("2d");
  if (!context) throw new Error("캔버스 없음");
  context.imageSmoothingQuality = "high";
  context.drawImage(renderer.domElement, 0, 0, OUTPUT, OUTPUT);

  scene.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.geometry.dispose();
    }
  });
  return output.toDataURL("image/webp", 0.86);
}

/**
 * 지구 육지 마스크: NASA Blue Marble(퍼블릭 도메인)에서 바다(파란색이 우세한 화소)를 빼고
 * 육지를 흰색으로 칠한 작은 등장방형 PNG를 만든다. 인트로 지구의 점 배치에 쓴다.
 */
async function makeLandmask(url: string, width: number): Promise<string> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const height = width / 2;
  const element = document.createElement("canvas");
  element.width = width;
  element.height = height;
  const context = element.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("캔버스 없음");
  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height);
  const data = pixels.data;
  for (let index = 0; index < data.length; index += 4) {
    const r = data[index] ?? 0;
    const g = data[index + 1] ?? 0;
    const b = data[index + 2] ?? 0;
    const water = b > r + 18 && b >= g - 6;
    const value = water ? 0 : 255;
    data[index] = value;
    data[index + 1] = value;
    data[index + 2] = value;
    data[index + 3] = 255;
  }
  context.putImageData(pixels, 0, 0);
  return element.toDataURL("image/png");
}

declare global {
  interface Window {
    renderProduct: (spec: RenderSpec, seed: number) => string;
    makeLandmask: (url: string, width: number) => Promise<string>;
    studioReady: boolean;
  }
}

window.renderProduct = renderSpec;
window.makeLandmask = makeLandmask;
window.studioReady = true;
