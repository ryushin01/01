import * as THREE from "three";

/** 시드 고정 2D 값 잡음 */
function hash(x: number, y: number, seed: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, seed);
  const b = hash(ix + 1, iy, seed);
  const c = hash(ix, iy + 1, seed);
  const d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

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

export interface Crater {
  x: number;
  z: number;
  radius: number;
  depth: number;
}

/** 이 지점의 높이(바위 지형 + 크레이터 + 긴 협곡) */
export function heightAt(x: number, z: number, craters: readonly Crater[]): number {
  let height =
    (fbm(x * 0.06, z * 0.06, 3) - 0.5) * 3.2 + (fbm(x * 0.25, z * 0.25, 9, 3) - 0.5) * 0.5;
  // 화면을 가로지르는 협곡(Valles Marineris 느낌)
  const canyon = Math.exp(-(((z - Math.sin(x * 0.12) * 3 + 2) / 1.6) ** 2));
  height -= canyon * 1.4 * (0.6 + fbm(x * 0.1, 3, 5) * 0.8);
  for (const crater of craters) {
    const distance = Math.hypot(x - crater.x, z - crater.z) / crater.radius;
    if (distance < 1.4) {
      const bowl = distance < 1 ? -(1 - distance * distance) * crater.depth : 0;
      const rim = Math.exp(-(((distance - 1) / 0.18) ** 2)) * crater.depth * 0.45;
      height += bowl + rim;
    }
  }
  return height;
}

const PALETTE = [
  new THREE.Color("#3a160a"),
  new THREE.Color("#7c3315"),
  new THREE.Color("#b8572a"),
  new THREE.Color("#d9884f"),
  new THREE.Color("#efc093"),
];

export function createTerrain(
  size: number,
  segments: number,
  craters: readonly Crater[],
): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(size, size, segments, segments);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.getAttribute("position");
  const colors = new Float32Array(position.count * 3);
  const color = new THREE.Color();
  for (let index = 0; index < position.count; index += 1) {
    const x = position.getX(index);
    const z = position.getZ(index);
    const height = heightAt(x, z, craters);
    position.setY(index, height);
    const t = THREE.MathUtils.clamp((height + 2.2) / 4.2, 0, 0.999) * (PALETTE.length - 1);
    const low = PALETTE[Math.floor(t)] ?? PALETTE[0];
    const high = PALETTE[Math.ceil(t)] ?? PALETTE[0];
    if (low && high) color.copy(low).lerp(high, t - Math.floor(t));
    // 먼지 얼룩
    color.multiplyScalar(0.85 + fbm(x * 0.4, z * 0.4, 21, 3) * 0.3);
    colors[index * 3] = color.r;
    colors[index * 3 + 1] = color.g;
    colors[index * 3 + 2] = color.b;
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }),
  );
}
