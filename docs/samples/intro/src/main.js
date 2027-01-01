// 인트로 견본: 원 0→100% → 사막의 문 → 구름 위 서울 → 광화문 → 옥상 망원경 → 입구 → 입장. 스크롤 하나로 앞뒤로 움직인다.

import { bloom } from "three/addons/tsl/display/BloomNode.js";
import {
  color,
  float,
  hash,
  luminance,
  mix,
  pass,
  renderOutput,
  screenUV,
  time,
  uniform,
  vec3,
  vec4,
} from "three/tsl";
import * as THREE from "three/webgpu";
import { createHero, LOOKS } from "./hero.js";
import { createSeoul, SITE } from "./seoul.js";

const $ = (s) => document.querySelector(s),
  q = new URLSearchParams(location.search),
  calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const variant = q.get("v") ?? "a",
  look = LOOKS[q.get("look") ?? "lateAfternoon"];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lin = (a, b, x) => clamp((x - a) / (b - a)),
  ss = (a, b, x) => {
    const t = lin(a, b, x);
    return t * t * (3 - 2 * t);
  };
const renderer = new THREE.WebGPURenderer({ antialias: true, canvas: $("#stage") });
await renderer.init();
renderer.shadowMap.enabled = true;
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const ring = $("#ring"),
  pct = $("#pct");
let loaded = 0,
  shown = 0;
const load = (v) => (loaded = Math.max(loaded, v));
load(0.15);
const hero = createHero(renderer, look);
load(0.45);

// 후처리: 배경 안개 → 번짐 → 톤 → 색 보정 → 필름 알갱이(원본과 같은 차례와 식)
const fade = uniform(0),
  white = uniform(0),
  whiteTint = uniform(new THREE.Color("#fffaf0"));
function chain(scene, camera, P, fogOn) {
  const ps = pass(scene, camera),
    out = ps.getTextureNode("output");
  let c = out;
  if (fogOn) {
    const z = ps.getViewZNode().negate(),
      k = z.smoothstep(P.fog.near, P.fog.far),
      sky = screenUV.y
        .oneMinus()
        .smoothstep(P.fog.y0, P.fog.y1)
        .oneMinus()
        .mul(P.fog.mask)
        .add(1 - P.fog.mask);
    c = vec4(mix(out.rgb, color(P.fog.color), k.mul(sky).mul(P.fog.strength)), 1);
  }
  const b = bloom(c, P.bloom, P.radius ?? 0, P.threshold ?? 0);
  let r = renderOutput(c.add(b), P.tone, null).rgb;
  const G = P.grade;
  r = mix(vec3(0.5), r, G.contrast);
  const l = luminance(r);
  r = r
    .add(
      float(0)
        .smoothstep(0, 1)
        .add(l.smoothstep(0, G.sr).oneMinus())
        .mul(G.shadows * 0.2),
    )
    .add(l.smoothstep(1 - G.hr, 1).mul(G.highlights * 0.2))
    .add(
      vec3(
        G.temperature * 0.08 - G.tint * 0.04,
        G.tint * 0.08,
        -G.temperature * 0.08 - G.tint * 0.04,
      ),
    )
    .max(0);
  if (P.cool)
    r = mix(vec3(luminance(r)), r, 0.72)
      .mul(vec3(0.97, 1.04, 0.98))
      .add(vec3(0.005, 0.012, 0.01));
  const n = hash(
    screenUV
      .mul(2000)
      .x.floor()
      .add(screenUV.mul(2000).y.floor().mul(2000))
      .add(time.mul(8).floor().mul(7919)),
  )
    .sub(0.5)
    .mul(0.05);
  const rp = new THREE.RenderPipeline(renderer);
  rp.outputColorTransform = false;
  rp.outputNode = vec4(mix(r.add(n).mul(fade), vec3(whiteTint), white), 1);
  return rp;
}
const heroPipe = chain(hero.scene, hero.camera, { ...look.post, cool: 1 }, true);
load(0.6);
const seoul = await createSeoul(renderer);
load(0.95);
const seoulPipe = chain(
  seoul.scene,
  seoul.camera,
  {
    tone: 4,
    bloom: 0.2,
    radius: 0.5,
    threshold: 0.95,
    grade: {
      contrast: 1.06,
      temperature: 0.22,
      tint: -0.06,
      highlights: 0.1,
      shadows: 0.1,
      sr: 0.3,
      hr: 0.8,
    },
  },
  false,
);

// 카메라 길: [진행, 자리, 보는 곳, 화각]
const B = seoul.base,
  X = SITE.x,
  Z = SITE.z,
  R = B + 52.75 * SITE.scale,
  V = (x, y, z) => new THREE.Vector3(x, y, z);
const K = [
  [0.27, V(X + 60, 3300, Z + 420), V(X, B, Z - 260), 50],
  [0.4, V(X + 40, 1700, Z + 900), V(X - 40, B, Z - 420), 50],
  [0.52, V(X - 210, 760, Z + 760), V(X - 40, B + 40, Z - 260), 48],
  [0.63, V(X - 190, R + 120, Z + 260), V(X, R - 8, Z), 46],
  [0.71, V(X - 48, R + 13, Z + 40), V(X, R + 9, Z), 46],
  [0.77, V(X - 96, R - 30, Z + 62), V(X - 10, R - 48, Z), 50],
  [0.84, V(X - 150, B + 42, Z + 56), V(X - 40, B + 20, Z), 46],
  [0.91, V(X - 96, B + 4.4, Z + 9), V(X - 41, B + 8.4, Z), 52],
  [0.955, V(X - 60, B + 3.2, Z), V(X - 36, B + 4.8, Z), 54],
  [1, V(X - 30, B + 3.2, Z), V(X, B + 4.6, Z), 58],
];
const cp = new THREE.CatmullRomCurve3(
    K.map((k) => k[1]),
    false,
    "centripetal",
  ),
  ct = new THREE.CatmullRomCurve3(
    K.map((k) => k[2]),
    false,
    "centripetal",
  ),
  tmp = V(0, 0, 0),
  tgt = V(0, 0, 0);
function fly(p) {
  let i = 0;
  while (i < K.length - 2 && p > K[i + 1][0]) i++;
  const a = K[i],
    b = K[i + 1];
  const t = clamp((p - a[0]) / (b[0] - a[0]));
  const u = (i + t) / (K.length - 1);
  cp.getPoint(u, tmp);
  ct.getPoint(u, tgt);
  const c = seoul.camera;
  c.position.copy(tmp);
  c.up.set(0, 1, 0);
  c.lookAt(tgt);
  c.fov = a[3] + (b[3] - a[3]) * t;
  if (innerWidth < innerHeight) c.fov *= 1.28;
  c.updateProjectionMatrix();
}

function size() {
  renderer.setSize(innerWidth, innerHeight, false);
  for (const c of [hero.camera, seoul.camera]) {
    c.aspect = innerWidth / innerHeight;
    c.updateProjectionMatrix();
  }
}
addEventListener("resize", size);
size();
const ease = (t) => {
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 20; i++) {
    const m = (lo + hi) / 2,
      x = 3 * m * (1 - m) ** 2 * 0.77 + 3 * m * m * (1 - m) * 0.175 + m ** 3;
    if (x < t) lo = m;
    else hi = m;
  }
  const m = (lo + hi) / 2;
  return 3 * m * m * (1 - m) * 1 + m ** 3;
};
let p = 0,
  opened = 0,
  now = performance.now(),
  force = null;
window.seek = (v) => {
  force = v;
  p = v;
};
window.P = () => p;
const IN = 0.22,
  MID = 0.27; // 문에 닿는 자리, 서울이 시작되는 자리
function frame(t) {
  const dt = Math.min(0.05, (t - now) / 1000);
  now = t;
  shown += (loaded - shown) * (1 - Math.exp(-dt * 3));
  if (loaded >= 1 && shown > 0.995) shown = 1;
  ring.style.strokeDashoffset = 1 - shown;
  pct.textContent = `${Math.round(shown * 100)}%`;
  if (shown === 1 && !opened) {
    opened = t;
    document.body.classList.add("open");
  }
  const since = opened ? (t - opened) / 1000 - 0.9 : -1,
    max = document.documentElement.scrollHeight - innerHeight,
    goal = clamp(scrollY / max);
  if (force === null) p += (goal - p) * (calm ? 1 : 1 - Math.exp(-dt * 7));
  document.body.dataset.part = p < IN ? "door" : p < 0.6 ? "sky" : p < 0.8 ? "roof" : "gate";
  const el = document.documentElement.style;
  el.setProperty("--hero", force !== null || since > 0 ? 1 - ss(0, IN * 0.4, p) : 0);
  el.setProperty("--sky", ss(MID + 0.02, MID + 0.07, p) * (1 - ss(0.43, 0.5, p)));
  el.setProperty("--enter", ss(0.9, 0.93, p) * (1 - ss(0.95, 0.975, p)));
  el.setProperty("--p", p);
  el.setProperty("--shop", ss(0.985, 1, p));
  fade.value = force !== null ? 1 : ss(0, 1.6, since);
  if (p < MID) {
    const c = hero.camera,
      k = clamp(p / IN),
      intro = force !== null ? 1 : ease(clamp(since / 4));
    const y0 = -0.6 * intro;
    if (variant === "a") {
      c.position.set(0, y0 + 0.1 * k, -20 - 7.05 * k * k * (1.5 - 0.5 * k));
      c.rotation.set(0, 0, 0);
      c.fov = 68 - 18 * k;
      white.value = ss(0.62, 1, k);
    } else {
      const m = clamp(k);
      c.position.set(0, y0 + (1.266 - y0) * m, -20 - 7 * m);
      c.rotation.set(-1.312 * m, 0, 0);
      c.fov = 68 - 18 * m;
      white.value = ss(0.72, 1, k);
    }
    if (innerWidth < innerHeight) c.fov = Math.min(84, c.fov * 1.12);
    c.updateProjectionMatrix();
    whiteTint.value.set("#fffaf0");
    renderer.toneMappingExposure = look.post.exposure;
    heroPipe.render();
  } else {
    fly(p);
    white.value = Math.max(1 - ss(MID, MID + 0.045, p), ss(0.965, 0.998, p));
    whiteTint.value.set(p > 0.6 ? "#faf6ec" : "#fffaf0");
    renderer.toneMappingExposure = 0.82;
    const c = seoul.camera.position,
      tt = t / 1000;
    for (const s of seoul.clouds) {
      s.position.x = s.userData.x + ((tt * 3) % 400);
      s.material.opacity = s.userData.op * ss(60, 420, s.position.distanceTo(c));
    }
    seoul.scope.rotation.y = tt * 0.12;
    const o = ss(0.925, 0.96, p);
    for (const l of seoul.leaves) l.position.x = l.userData.x * (1 + o * 0.94);
    seoulPipe.render();
  }
  window.ready = opened ? 1 : 0;
}
renderer.setAnimationLoop(frame);
load(1);
$("#skip").onclick = () => scrollTo({ top: 1e9, behavior: "instant" });
