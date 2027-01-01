// 첫 장면: 달의 해들리 평원(아폴로 15호 착륙지의 실제 지형)에 선 우주인이 지구를 바라본다.
// 로딩의 원(0)이 지구의 테두리가 되고 가운데 막대(1)가 우주인이 된다.

import {
  attribute,
  bumpMap,
  cameraPosition,
  color,
  dot,
  Fn,
  float,
  mix,
  normalize,
  normalLocal,
  normalWorld,
  positionLocal,
  positionWorld,
  select,
  sin,
  texture,
  time,
  uniform,
  uv,
  vec2,
  vec3,
} from "three/tsl";
import * as THREE from "three/webgpu";
import { breathe, due } from "./breathe.mjs";
import { noiseTexture } from "./noise.mjs";
import { createPack } from "./pack.mjs";

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// 씨앗이 정해진 난수: 다시 열어도 같은 달 표면
const random = (seed) => () => {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
};

export const EARTH = { distance: 20000, radius: 4300 };
const SUN = new THREE.Vector3(-0.76, 0.35, 0.46).normalize();

export async function createMoon() {
  const scene = new THREE.Scene();
  const load = new THREE.TextureLoader();
  const picture = async (name, srgb = true) => {
    const t = await load.loadAsync(`/intro/${name}.webp`);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const bytes = async (name) => (await fetch(`/intro/${name}.bin`)).arrayBuffer();
  const [dem, suitData, day, asia, clouds, lights] = await Promise.all([
    bytes("hadley"),
    bytes("suit"),
    picture("earth"),
    picture("asia"),
    picture("clouds", false),
    picture("lights"),
  ]);

  // ── 땅: 가까이는 분화구와 자갈, 멀리는 실제 해들리 지형
  const H = new Uint16Array(dem);
  const N = 384;
  const SPAN = 9000;
  const U0 = 0.44;
  const V0 = 0.5;
  const sample = (u, v) => {
    const x = Math.min(N - 1.001, Math.max(0, u * (N - 1)));
    const y = Math.min(N - 1.001, Math.max(0, v * (N - 1)));
    const i = Math.floor(x);
    const j = Math.floor(y);
    const a = x - i;
    const b = y - j;
    const at = (p, q) => H[q * N + p] / 65535;
    return (
      (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) +
      (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
    );
  };
  const base = sample(U0, V0);
  const far = (x, z) => (sample(U0 - z / SPAN, V0 + x / SPAN) - base) * 820;
  const next = random(20270102);
  const craters = Array.from({ length: 230 }, () => {
    const a = next() * Math.PI * 2;
    const d = 3.5 + 150 * next() ** 1.7;
    const r = Math.min(d * 0.42, 0.35 + 9 * next() ** 5 + d * 0.03 * next());
    return [Math.sin(a) * d, Math.cos(a) * d, r];
  });
  const bowls = Array.from({ length: 70 }, () => {
    const a = next() * Math.PI * 2;
    const d = 420 + 3800 * next() ** 1.3;
    return [Math.sin(a) * d, Math.cos(a) * d, 14 + 90 * next() ** 3 + d * 0.012];
  });
  const near = (x, z) => {
    let y =
      0.1 * Math.sin(x * 0.21 + 1.3) * Math.sin(z * 0.17) +
      0.05 * Math.sin(x * 0.63 + z * 0.4) * Math.sin(z * 0.71 - x * 0.2);
    for (const [cx, cz, r] of craters) {
      const dx = x - cx;
      const dz = z - cz;
      if (Math.abs(dx) > r * 2.2 || Math.abs(dz) > r * 2.2) continue;
      const t = Math.hypot(dx, dz) / r;
      // 안쪽은 오목한 그릇, 둘레는 살짝 솟은 테
      if (t < 1) y += r * 0.2 * (t * t - 1) + r * 0.05 * t ** 6;
      else if (t < 2.2) y += r * 0.05 * (1 - (t - 1) / 1.2) ** 2;
    }
    return y;
  };
  // 멀리 있는 산비탈의 잔 굴곡과 작은 분화구
  const rough = (x, z) => {
    let y = 0;
    let a = 11;
    let f = 0.0052;
    for (let o = 0; o < 5; o++) {
      y += a * Math.sin(x * f + 1.7 * o + Math.sin(z * f * 1.3)) * Math.sin(z * f * 0.9 + o);
      a *= 0.5;
      f *= 2.3;
    }
    for (const [cx, cz, r] of bowls) {
      const t = Math.hypot(x - cx, z - cz) / r;
      if (t < 1) y += r * 0.2 * (t * t - 1) + r * 0.06 * t ** 6;
      else if (t < 2) y += r * 0.06 * (2 - t) ** 2;
    }
    return y;
  };
  const ground = (x, z) => {
    const d = Math.hypot(x, z);
    const out = smooth(90, 520, d);
    // 우주인이 선 자리는 평평하게
    const path = Math.hypot(x * 1.5, Math.max(0, Math.abs(z - 3.2) - 3.4));
    return near(x, z) * smooth(0.5, 4.2, path) * (1 - out) + (far(x, z) + rough(x, z) * out) * out;
  };
  const RINGS = 330;
  const SPOKES = 460;
  const position = [];
  const index = [];
  for (let i = 0; i <= RINGS; i++) {
    if (due()) await breathe();
    const r = 0.12 * (7600 / 0.12) ** (i / RINGS);
    for (let j = 0; j <= SPOKES; j++) {
      const a = (j / SPOKES) * Math.PI * 2;
      const x = Math.sin(a) * r;
      const z = -Math.cos(a) * r;
      position.push(x, ground(x, z), z);
      if (i < RINGS && j < SPOKES) {
        const k = i * (SPOKES + 1) + j;
        index.push(k, k + 1, k + SPOKES + 1, k + 1, k + SPOKES + 2, k + SPOKES + 1);
      }
    }
  }
  const land = new THREE.BufferGeometry();
  land.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  land.setIndex(index);
  land.computeVertexNormals();
  const fine = await noiseTexture(1024, 24, 6, 3);
  const broad = await noiseTexture(512, 6, 5, 9);
  const g = positionWorld.xz;
  const close = cameraPosition.distance(positionWorld).smoothstep(6, 90).oneMinus();
  const dust = new THREE.MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  const patch = mix(texture(broad, g.mul(0.0031)).r, texture(broad, g.mul(0.03)).r, close.mul(0.6))
    .mul(0.5)
    .add(texture(broad, g.mul(0.00083)).r.mul(0.5));
  const grain = texture(fine, g.mul(0.9)).r;
  dust.colorNode = mix(
    color("#5f5d5a"),
    color("#aeaaa3"),
    patch.mul(0.7).add(mix(float(0.15), grain.mul(0.3), close)),
  ).mul(mix(float(0.97), texture(fine, g.mul(3.1)).r.mul(0.3).add(0.82), close));
  dust.normalNode = bumpMap(
    grain
      .mul(0.05)
      .add(texture(fine, g.mul(0.23)).r.mul(0.16))
      .add(texture(fine, g.mul(4.2)).r.mul(0.012))
      .mul(close),
    float(1.6),
  );
  const moon = new THREE.Mesh(land, dust);
  moon.receiveShadow = true;
  moon.castShadow = true;
  moon.frustumCulled = false;
  scene.add(moon);

  await breathe();
  // 바위: 모난 돌 몇 가지를 크기와 방향만 바꿔 흩뿌림
  const rock = new THREE.IcosahedronGeometry(1, 2);
  const rp = rock.attributes.position;
  for (let i = 0; i < rp.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(rp, i);
    const k =
      0.78 +
      0.26 * Math.sin(v.x * 3.1 + 1) * Math.sin(v.y * 2.7) +
      0.16 * Math.sin(v.z * 5.3 + v.x * 2);
    rp.setXYZ(i, v.x * k, v.y * k * 0.72, v.z * k);
  }
  rock.computeVertexNormals();
  const stone = new THREE.MeshStandardNodeMaterial({ roughness: 0.95, flatShading: true });
  stone.colorNode = mix(color("#77726b"), color("#aaa398"), texture(fine, g.mul(0.7)).r);
  const stones = new THREE.InstancedMesh(rock, stone, 620);
  const m4 = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  for (let i = 0; i < stones.count; i++) {
    const a = next() * Math.PI * 2;
    const d = 2.6 + 120 * next() ** 1.8;
    const x = Math.sin(a) * d;
    const z = Math.cos(a) * d;
    // 카메라 앞 길에는 잔돌만
    const clear = z > -2 && z < 7 && Math.abs(x) < 2.4 ? 0.22 : 1;
    const s = clear * Math.min(0.025 + 0.5 * next() ** 9 + d * 0.0035 * next(), d * 0.05);
    turn.setFromEuler(new THREE.Euler(next() * 0.5, next() * 6.3, next() * 0.5));
    m4.compose(new THREE.Vector3(x, ground(x, z) - s * 0.15, z), turn, new THREE.Vector3(s, s, s));
    stones.setMatrixAt(i, m4);
  }
  stones.castShadow = stones.receiveShadow = true;
  stones.frustumCulled = false;
  scene.add(stones);

  // 발자국: 걸어온 길. 밑창 무늬를 그려 땅에 얹음
  const sole = document.createElement("canvas");
  sole.width = 128;
  sole.height = 256;
  const pen = sole.getContext("2d");
  pen.fillStyle = "rgb(30 28 26 / .42)";
  pen.beginPath();
  pen.ellipse(64, 84, 42, 72, 0, 0, 7);
  pen.ellipse(64, 198, 35, 44, 0, 0, 7);
  pen.fill();
  pen.globalCompositeOperation = "source-atop";
  pen.fillStyle = "rgb(196 190 182 / .42)";
  for (let y = 18; y < 244; y += 19) pen.fillRect(10, y, 108, 7);
  const print = new THREE.CanvasTexture(sole);
  print.colorSpace = THREE.SRGBColorSpace;
  const step = new THREE.MeshStandardNodeMaterial({
    map: print,
    transparent: true,
    depthWrite: false,
    roughness: 1,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  });
  const foot = new THREE.PlaneGeometry(0.13, 0.31).rotateX(-Math.PI / 2);
  for (let i = 0; i < 17; i++) {
    const t = i / 16;
    const z = 0.42 + i * 0.62;
    const x = 0.55 * Math.sin(t * 2.3) * t * 2.2 + (i % 2 ? 0.13 : -0.13);
    const mesh = new THREE.Mesh(foot, step);
    mesh.position.set(x, ground(x, z) + 0.012, z);
    mesh.rotation.y = -0.16 * t + (i % 2 ? -0.1 : 0.1);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  await breathe();
  // ── 우주인: 보통의 흰 우주복. NASA EMU에서 제트 배낭을 떼고 표시와 장식 없이 모두 흰색
  const [points, corners] = new Uint32Array(suitData, 0, 2);
  const suit = new THREE.BufferGeometry();
  let at = 8;
  const take = (Type, n, size, normal) => {
    const a = new THREE.BufferAttribute(new Type(suitData, at, n * size), size, normal);
    at += n * size * Type.BYTES_PER_ELEMENT;
    return a;
  };
  const q = take(Int16Array, points, 4).array;
  suit.setAttribute(
    "position",
    new THREE.BufferAttribute(
      Float32Array.from({ length: points * 3 }, (_, i) => q[((i / 3) | 0) * 4 + (i % 3)] / 15000),
      3,
    ),
  );
  suit.setAttribute("normal", take(Int8Array, points, 4, true));
  suit.setAttribute("tint", take(Uint8Array, points, 4, true));
  suit.setIndex(take(Uint16Array, corners, 1));
  const cloth = new THREE.MeshPhysicalNodeMaterial({ metalness: 0 });
  const tint = attribute("tint", "vec4");
  await breathe();
  // 태극기: 왼쪽 어깨. 옷의 자리를 재어 그 위에 그려 넣음
  const flag = await load.loadAsync("/intro/taegukgi.svg");
  flag.colorSpace = THREE.SRGBColorSpace;
  flag.anisotropy = 16;
  const reach = (test) => {
    const box = new THREE.Box3();
    const v = new THREE.Vector3();
    for (let i = 0; i < points; i++) {
      v.fromBufferAttribute(suit.attributes.position, i);
      if (test(v)) box.expandByPoint(v);
    }
    return box;
  };
  const arm = reach((v) => v.x < -0.2 && v.y > 1.4 && v.y < 1.5);
  const sew = (u, v, width, facing) => {
    const at = vec2(u.div(width).add(0.5), v.div((width * 2) / 3).add(0.5));
    const inside = facing
      .and(at.x.greaterThan(0))
      .and(at.x.lessThan(1))
      .and(at.y.greaterThan(0))
      .and(at.y.lessThan(1));
    return { at, inside };
  };
  const shoulder = sew(
    positionLocal.z.sub((arm.min.z + arm.max.z) / 2),
    positionLocal.y.sub(1.47),
    0.13,
    normalLocal.x.lessThan(-0.35).and(positionLocal.x.lessThan(-0.15)),
  );
  const weave = texture(fine, positionLocal.xy.mul(5).add(positionLocal.z)).r;
  const dyed = select(shoulder.inside, texture(flag, shoulder.at).rgb, tint.rgb.pow(2.2));
  cloth.colorNode = dyed.mul(weave.mul(0.08).add(0.8));
  cloth.roughnessNode = tint.a;
  // 천의 잔주름
  cloth.normalNode = bumpMap(
    texture(broad, positionLocal.xy.mul(vec2(0.9, 2.1)).add(positionLocal.z.mul(0.7)))
      .r.mul(0.05)
      .add(texture(fine, positionLocal.xy.mul(2.2).add(positionLocal.z)).r.mul(0.006)),
    float(0.9),
  );
  cloth.sheen = 0.25;
  cloth.sheenRoughness = 0.4;
  cloth.sheenColor = new THREE.Color("#cfd6e6");
  const man = new THREE.Mesh(suit, cloth);
  man.scale.set(0.93, 0.95, 0.95);
  man.rotation.y = 0;
  man.position.y = ground(0, 0) - 0.008;
  man.castShadow = man.receiveShadow = true;
  const torso = reach((v) => Math.abs(v.x - 0.05) < 0.14 && v.y > 1.15 && v.y < 1.5);
  man.add(createPack(fine, broad, { x: 0.05, back: torso.max.z, chest: torso.min.z }));
  scene.add(man);

  await breathe();
  // ── 빛: 공기가 없어 해는 세고 그늘은 검다. 땅이 되비친 빛과 지구빛만 조금
  const sun = new THREE.DirectionalLight("#fffdf9", 4.4);
  sun.position.copy(SUN).multiplyScalar(60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, {
    left: -16,
    right: 16,
    top: 16,
    bottom: -16,
    near: 1,
    far: 140,
  });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, new THREE.HemisphereLight("#5d6c88", "#8b8883", 0.95));

  await breathe();
  // ── 지구: 낮과 밤, 구름과 그림자, 바다의 반짝임, 얇은 공기
  const globe = new THREE.Group();
  const spin = uniform(0);
  const shade = uniform(1);
  const detail = uniform(0);
  const toSun = vec3(SUN.x, SUN.y, SUN.z);
  const surface = new THREE.MeshBasicNodeMaterial({ fog: false });
  const sky = (offset) => texture(clouds, uv().add(vec2(spin.add(offset), 0))).a;
  surface.colorNode = Fn(() => {
    const n = normalWorld;
    const look = normalize(cameraPosition.sub(positionWorld));
    const light = dot(n, toSun);
    const lit = light.smoothstep(-0.1, 0.35).mul(light.mul(0.55).add(0.5));
    // 동아시아(동경 100~150°, 북위 15~55°)는 자세한 조각을 겹침
    const at = vec2(
      uv().x.mul(360).sub(180).sub(100).div(50),
      uv().y.mul(180).sub(90).sub(15).div(40),
    );
    const inside = at.x
      .smoothstep(0, 0.12)
      .mul(at.x.smoothstep(0.88, 1).oneMinus())
      .mul(at.y.smoothstep(0, 0.12))
      .mul(at.y.smoothstep(0.88, 1).oneMinus());
    const ground = mix(texture(day, uv()).rgb, texture(asia, at).rgb, inside);
    const sea = ground.b.sub(ground.r).smoothstep(0, 0.3);
    // 구름 그림은 가까이서 뭉개지므로 잔결을 곱해 가장자리를 살림
    const puff = texture(fine, uv().mul(vec2(64, 32)))
      .r.mul(0.6)
      .add(texture(fine, uv().mul(vec2(190, 95))).r.mul(0.4));
    const cloud = mix(sky(0), sky(0).add(puff.sub(0.5).mul(0.9)).smoothstep(0.12, 0.95), detail)
      .add(detail.mul(0.12))
      .saturate();
    const half = normalize(look.add(toSun));
    const glint = dot(n, half).max(0).pow(60).mul(sea).mul(0.5);
    const base = ground.mul(1.25).mul(cloud.mul(0.35).oneMinus()).add(glint);
    const city = texture(lights, uv()).rgb.mul(light.smoothstep(-0.16, 0.04).oneMinus()).mul(1.3);
    const white = mix(base, vec3(0.97, 0.98, 1), cloud.mul(0.94));
    const edge = dot(n, look).max(0).oneMinus();
    const haze = edge.pow(2.6).mul(0.75);
    return mix(white.mul(lit), vec3(0.32, 0.58, 1).mul(lit.add(0.02)), haze)
      .add(city.mul(cloud.oneMinus()))
      .mul(1.15)
      .mul(shade);
  })();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(EARTH.radius, 160, 96), surface);
  globe.add(ball);
  const air = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  air.colorNode = Fn(() => {
    const look = normalize(cameraPosition.sub(positionWorld));
    const rim = dot(normalWorld.negate(), look).max(0);
    const lit = dot(normalWorld, toSun).smoothstep(-0.25, 0.5);
    return vec3(0.25, 0.52, 1).mul(rim.pow(3.2).mul(lit).mul(3.4)).mul(shade);
  })();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(EARTH.radius * 1.045, 128, 64), air);
  globe.add(shell);
  // 한반도(북위 37.6°, 동경 127°)가 달 쪽을 보게
  ball.rotation.set(0, 0, 0);
  globe.rotation.order = "XYZ";
  scene.add(globe);

  // 별: 아주 옅게
  const spots = new Float32Array(1500 * 3);
  for (let i = 0; i < 1500; i++) {
    const v = new THREE.Vector3(next() - 0.5, next() * 0.5, next() - 0.5)
      .normalize()
      .multiplyScalar(60000);
    spots.set([v.x, v.y, v.z], i * 3);
  }
  const dots = new THREE.BufferGeometry();
  dots.setAttribute("position", new THREE.BufferAttribute(spots, 3));
  const starlight = new THREE.PointsNodeMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  starlight.colorNode = vec3(0.55, 0.6, 0.7).mul(
    sin(time.mul(0.6).add(positionWorld.x)).mul(0.12).add(0.5),
  );
  const stars = new THREE.Points(dots, starlight);
  stars.frustumCulled = false;
  scene.add(stars);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 90000);
  return { scene, camera, globe, ball, man, sun, spin, shade, detail, ground, moon };
}
