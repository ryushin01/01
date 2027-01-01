// 첫 장면: 해 질 녘 사막의 빛나는 문. 카메라·하늘·안개·빛의 수치는 레퍼런스(lucerra.co) 원본 코드의 값이다.

import { SkyMesh } from "three/addons/objects/SkyMesh.js";
import {
  bumpMap,
  color,
  float,
  fog,
  mix,
  positionView,
  positionWorld,
  texture,
  time,
  vec2,
  vec3,
} from "three/tsl";
import * as THREE from "three/webgpu";

export const LOOKS = {
  lateAfternoon: {
    sky: {
      elevation: 3.5,
      azimuth: -107.8,
      turbidity: 1.7,
      rayleigh: 2.21,
      mie: 0.027,
      g: 0.81,
      cover: 0.45,
      density: 0.67,
      cloudElevation: 0.54,
    },
    fog: {
      far: 42,
      scale: 80,
      spread: 6,
      alpha: 0.99,
      maxH: 10,
      feather: 10,
      noise: 0.212,
      speed: 0.098,
      wind: 4,
      stretch: 1.88,
      a: 0.87,
      b: 2.75,
      c: 0.78,
      contrast: 1.24,
      ground: "#fff8f0",
    },
    door: 3.5,
    light: [21.6, 76, 3.14],
    post: {
      tone: 2,
      exposure: 0.53,
      fog: { near: 0.05, far: 300, strength: 0.46, mask: 0.52, y0: 0.51, y1: 1, color: "#2e74ff" },
      bloom: 0.52,
      grade: {
        contrast: 1.14,
        temperature: 0.32,
        tint: -0.22,
        highlights: 0.21,
        shadows: 0.47,
        sr: 0.05,
        hr: 0.8,
      },
    },
  },
  sunset: {
    sky: {
      elevation: 0,
      azimuth: -132.2,
      turbidity: 14.8,
      rayleigh: 3.56,
      mie: 0.1,
      g: 0.978,
      cover: 0.31,
      density: 1,
      cloudElevation: 0,
    },
    fog: {
      far: 42,
      scale: 80,
      spread: 6,
      alpha: 0.99,
      maxH: 10,
      feather: 10,
      noise: 0.152,
      speed: 0.098,
      wind: 3.24,
      stretch: 1.88,
      a: 0.87,
      b: 2.75,
      c: 0.78,
      contrast: 1.24,
      ground: "#ffe0bd",
    },
    door: 3,
    light: [29.7, 76, 3.63],
    post: {
      tone: 2,
      exposure: 0.31,
      fog: { near: 0.05, far: 300, strength: 0.57, mask: 1, y0: 0, y1: 1, color: "#ff7300" },
      bloom: 0.64,
      grade: {
        contrast: 1.03,
        temperature: 0.39,
        tint: -0.07,
        highlights: 1,
        shadows: 0.47,
        sr: 0.05,
        hr: 0.8,
      },
    },
  },
};

// 이어 붙여도 이음매가 없는 잡음 그림(값 잡음 여러 겹)
export function noiseTexture(size = 512, cells = 8, octaves = 5, seed = 1, ridged = false) {
  const rnd = (x, y, o) => {
    let h = (x * 374761393 + y * 668265263 + (seed + o * 97) * 982451653) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const data = new Float32Array(size * size);
  let lo = 9,
    hi = -9;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let v = 0,
        a = 0.5,
        c = cells;
      for (let o = 0; o < octaves; o++) {
        const fx = (x / size) * c,
          fy = (y / size) * c,
          ix = Math.floor(fx),
          iy = Math.floor(fy);
        let u = fx - ix,
          w = fy - iy;
        u = u * u * (3 - 2 * u);
        w = w * w * (3 - 2 * w);
        const n =
          (rnd(ix % c, iy % c, o) * (1 - u) + rnd((ix + 1) % c, iy % c, o) * u) * (1 - w) +
          (rnd(ix % c, (iy + 1) % c, o) * (1 - u) + rnd((ix + 1) % c, (iy + 1) % c, o) * u) * w;
        v += a * (ridged ? 1 - Math.abs(n * 2 - 1) : n);
        a *= 0.5;
        c *= 2;
      }
      data[y * size + x] = v;
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  const out = new Uint8Array(size * size * 4);
  for (let i = 0; i < data.length; i++) {
    const v = ((data[i] - lo) / (hi - lo)) * 255;
    out.set([v, v, v, 255], i * 4);
  }
  const t = new THREE.DataTexture(out, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export function createHero(renderer, look) {
  const scene = new THREE.Scene(),
    L = look;
  const sky = new SkyMesh();
  sky.scale.setScalar(1e4);
  sky.frustumCulled = false;
  const sun = new THREE.Vector3().setFromSphericalCoords(
    1,
    THREE.MathUtils.degToRad(90 - L.sky.elevation),
    THREE.MathUtils.degToRad(L.sky.azimuth),
  );
  sky.rayleigh.value = L.sky.rayleigh;
  sky.mieCoefficient.value = (L.sky.mie * L.sky.turbidity) / 2;
  sky.mieDirectionalG.value = L.sky.g;
  sky.sunPosition.value.copy(sun);
  sky.cloudCoverage.value = L.sky.cover;
  sky.cloudDensity.value = L.sky.density;
  sky.cloudElevation.value = L.sky.cloudElevation;
  const env = new THREE.Scene();
  env.add(sky);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, 0, 0.1, 2e4).texture;
  scene.add(sky);

  // 모래땅: 앞은 평평하고 멀리 양쪽에 둔덕. 원본처럼 왼쪽은 낮고 뾰족하게, 오른쪽은 길고 둥글게
  const geo = new THREE.PlaneGeometry(260, 200, 260, 200);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i) - 70;
    const far = smooth(-34, -74, z);
    const bell = (cx, cz, sx, sz, h) =>
      h * Math.exp(-(((x - cx) / sx) ** 2) - ((z - cz) / sz) ** 2);
    let y =
      far *
      (bell(-44, -84, 17, 16, 6.4) +
        bell(-70, -92, 24, 18, 5.5) +
        bell(46, -88, 24, 17, 7.2) +
        bell(78, -92, 30, 20, 8.6) +
        bell(18, -104, 26, 16, 3));
    y +=
      0.05 * Math.sin(x * 0.7 + z * 0.33) * Math.sin(z * 0.41 - x * 0.2) +
      0.02 * Math.sin(x * 2.3) * Math.sin(z * 1.9);
    p.setXYZ(i, x, y - 1.06 - 0.5 * smooth(-26, -19, z), z);
  }
  geo.computeVertexNormals();
  const fine = noiseTexture(1024, 20, 6, 3, true),
    broad = noiseTexture(512, 5, 5, 9),
    smoke = noiseTexture(512, 6, 6, 5);
  const sand = new THREE.MeshStandardNodeMaterial({ roughness: 0.96, metalness: 0 });
  const g = positionWorld.xz;
  // 모래: 넓은 얼룩은 옅게, 가까이는 잔물결(바람 결)
  const rip = texture(fine, vec2(g.x.mul(0.34), g.y.mul(0.9))).r,
    grain = texture(fine, g.mul(1.7)).r,
    wide = texture(broad, g.mul(0.018)).r;
  sand.colorNode = mix(color("#8a5a47"), color("#b98468"), wide.mul(0.45).add(rip.mul(0.55))).mul(
    grain.mul(0.25).add(0.85),
  );
  sand.normalNode = bumpMap(
    rip
      .mul(0.75)
      .add(grain.mul(0.22))
      .add(texture(broad, g.mul(0.25)).r.mul(0.5)),
    float(1.25),
  );
  const land = new THREE.Mesh(geo, sand);
  scene.add(land);

  // 문: 위아래가 비스듬한 흰 막대(숫자 1). 크기·자리는 원본 모델의 값(폭 0.58, 높이 4.2, 두께 0.49)
  const s = new THREE.Shape();
  const w = 0.29,
    h = 1.95,
    k = 0.17;
  s.moveTo(-w, -h - k + 0.17);
  s.lineTo(w, -h + k - 0.17);
  s.lineTo(w, h + k - 0.17);
  s.lineTo(-w, h - k - 0.17);
  s.closePath();
  const dg = new THREE.ExtrudeGeometry(s, { depth: 0.49, bevelEnabled: false });
  dg.translate(0, 0, -0.245);
  const glow = new THREE.MeshBasicNodeMaterial({ fog: false });
  glow.colorNode = vec3(L.door * 1.6);
  const door = new THREE.Mesh(dg, glow);
  door.position.set(0, 1.02, -27.17);
  scene.add(door);
  const lamp = new THREE.PointLight("#ffffff", L.light[0] * 2.2, L.light[1], L.light[2]);
  lamp.position.set(0, -0.2, -26.6);
  scene.add(lamp);

  // 땅에 깔리는 안개(원본 식 그대로)
  const F = L.fog,
    far = positionView.z.negate().smoothstep(0, F.far),
    q = vec2(positionWorld.x, positionWorld.z).mul(F.noise),
    st = vec2(q.x.mul(F.stretch), q.y),
    t = time.mul(F.speed);
  const sm = (k2, off) => texture(smoke, st.mul(k2).add(off)).r;
  const u = sm(F.a, vec2(t.negate(), t.mul(0.4)))
    .mul(sm(F.b, vec2(t.negate(), 0.75)))
    .mul(sm(F.c, vec2(t.negate(), t.mul(-0.35))))
    .mul(F.wind)
    .mul(F.contrast)
    .add(0.2)
    .saturate();
  const rise = far.mul(F.scale).mul(F.spread).sub(positionWorld.y).div(5).saturate(),
    cap = positionWorld.y.smoothstep(F.maxH, F.maxH + F.feather).oneMinus();
  const ground = color(F.ground).mul(0.75);
  scene.fogNode = fog(
    far.oneMinus().mix(ground, ground.mul(u.mul(0.8).add(0.2))),
    far
      .oneMinus()
      .mul(F.alpha * 0.34)
      .mul(u.sub(0.2).max(0))
      .mul(rise.mul(cap))
      .saturate(),
  );
  sky.material.fog = false;
  const camera = new THREE.PerspectiveCamera(68, 1, 0.01, 2e4);
  return { scene, camera, door, lamp, glow };
}
