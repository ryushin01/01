/**
 * 지형 지도의 땅을 만든다. 사진이나 높이 지도 파일 없이 잡음 함수로 높낮이와 색을 계산한다(절차적 생성).
 */
import * as THREE from "three";

/**
 * 좌표와 시드로 0~1 사이의 "가짜 난수"를 만든다. 같은 입력이면 늘 같은 값이라 지형이 매번 같다.
 */
function hash(x: number, y: number, seed: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * 값 잡음: 격자 네 꼭짓점의 난수를 부드럽게 섞어 연속된 값을 만든다(인접한 지점은 비슷한 높이가 된다).
 */
function valueNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  // smoothstep 곡선으로 섞는 비율을 부드럽게
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, seed);
  const b = hash(ix + 1, iy, seed);
  const c = hash(ix, iy + 1, seed);
  const d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

/**
 * fbm(프랙털 브라운 운동): 잡음을 크기를 줄이고 촘촘하게 하며 여러 겹 쌓는다. 큰 굴곡 위에 잔 굴곡이 얹힌 자연스러운 모양이 된다.
 */
export function fbm(x: number, y: number, seed = 1, octaves = 5): number {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  for (let octave = 0; octave < octaves; octave += 1) {
    value += amplitude * valueNoise(x * frequency, y * frequency, seed + octave * 13);
    frequency *= 2.02;
    amplitude *= 0.5;
  }
  return value;
}

/**
 * 크레이터 하나: 위치, 반지름, 깊이
 */
export interface Crater {
  x: number;
  z: number;
  radius: number;
  depth: number;
}

/**
 * 한 지점의 높이: 바위 지형(큰 굴곡 + 잔 굴곡) - 긴 협곡 + 크레이터(패인 그릇과 둘레의 턱)
 */
export function heightAt(x: number, z: number, craters: readonly Crater[]): number {
  let height =
    (fbm(x * 0.06, z * 0.06, 3) - 0.5) * 3.2 + (fbm(x * 0.25, z * 0.25, 9, 3) - 0.5) * 0.5;
  // 화면을 가로지르는 협곡. exp(-x²) 꼴은 가운데가 1이고 멀어질수록 0에 가까워지는 종 모양이다.
  const canyon = Math.exp(-(((z - Math.sin(x * 0.12) * 3 + 2) / 1.6) ** 2));
  height -= canyon * 1.4 * (0.6 + fbm(x * 0.1, 3, 5) * 0.8);
  for (const crater of craters) {
    const distance = Math.hypot(x - crater.x, z - crater.z) / crater.radius;
    // 크레이터 안쪽은 그릇처럼 파고(bowl), 가장자리에는 턱(rim)을 올린다.
    if (distance < 1.4) {
      const bowl = distance < 1 ? -(1 - distance * distance) * crater.depth : 0;
      const rim = Math.exp(-(((distance - 1) / 0.18) ** 2)) * crater.depth * 0.45;
      height += bowl + rim;
    }
  }
  return height;
}

// 높이에 따라 섞어 쓰는 화성 색 다섯 단계(낮은 곳 어두운 갈색 → 높은 곳 밝은 살구색)
const PALETTE = [
  new THREE.Color("#3a160a"),
  new THREE.Color("#7c3315"),
  new THREE.Color("#b8572a"),
  new THREE.Color("#d9884f"),
  new THREE.Color("#efc093"),
];

/**
 * 지형 메시를 만든다: 평면을 잘게 나눠(segments) 꼭짓점마다 높이와 색을 정한다.
 */
export function createTerrain(
  size: number,
  segments: number,
  craters: readonly Crater[],
): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(size, size, segments, segments);
  // 평면은 기본이 세워진 모양이라 눕힌다(-90도).
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.getAttribute("position");
  const colors = new Float32Array(position.count * 3);
  const color = new THREE.Color();
  for (let index = 0; index < position.count; index += 1) {
    const x = position.getX(index);
    const z = position.getZ(index);
    const height = heightAt(x, z, craters);
    position.setY(index, height);
    // 높이를 0~1로 바꿔 팔레트의 두 색 사이를 섞는다.
    const t = THREE.MathUtils.clamp((height + 2.2) / 4.2, 0, 0.999) * (PALETTE.length - 1);
    const low = PALETTE[Math.floor(t)] ?? PALETTE[0];
    const high = PALETTE[Math.ceil(t)] ?? PALETTE[0];
    if (low && high) color.copy(low).lerp(high, t - Math.floor(t));
    // 먼지 얼룩: 색을 85~115% 사이로 흔든다.
    color.multiplyScalar(0.85 + fbm(x * 0.4, z * 0.4, 21, 3) * 0.3);
    colors[index * 3] = color.r;
    colors[index * 3 + 1] = color.g;
    colors[index * 3 + 2] = color.b;
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  // 법선(면이 바라보는 방향)을 다시 계산해야 빛이 굴곡을 따라 맺힌다.
  geometry.computeVertexNormals();
  return new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }),
  );
}
