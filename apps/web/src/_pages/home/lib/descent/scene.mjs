/**
 * 인트로의 3D 장면: 달에 선 우주인과 지구 → 구름 아래 도시 → 매장 옥상의 망원경 → 1층 입구.
 * 진행값 p(0~1) 하나로 앞뒤로 움직인다. 화면(대화상자·글자·버튼)은 ui/descent-intro.tsx가 맡는다.
 * 셰이더 노드(TSL)를 이어 붙이는 코드라 자바스크립트로 두고, 밖에서 쓰는 모양은 scene.d.mts에 적는다.
 */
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
import { breathe } from "./breathe.mjs";
import { createCity } from "./city.mjs";
import { createMoon, EARTH } from "./moon.mjs";

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lin = (a, b, x) => clamp((x - a) / (b - a)),
  ss = (a, b, x) => {
    const t = lin(a, b, x);
    return t * t * (3 - 2 * t);
  };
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

// 지구의 구름에 닿는 자리, 도시가 시작되는 자리
const IN = 0.24;
const MID = 0.27;

export async function createDescent({ canvas, region, onLoad }) {
  const renderer = new THREE.WebGPURenderer({ antialias: true, canvas });
  await renderer.init();
  renderer.shadowMap.enabled = true;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  onLoad(0.15);
  const hero = await createMoon();
  onLoad(0.45);
  const fade = uniform(0),
    white = uniform(0),
    whiteTint = uniform(new THREE.Color("#fffaf0"));
  let tall = false;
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
  const heroPipe = chain(
    hero.scene,
    hero.camera,
    {
      tone: 4,
      bloom: 0.22,
      radius: 0.55,
      threshold: 0.9,
      grade: {
        contrast: 1.08,
        temperature: 0.05,
        tint: 0,
        highlights: 0.12,
        shadows: 0,
        sr: 0.2,
        hr: 0.8,
      },
    },
    false,
  );
  onLoad(0.6);
  const city = await createCity(renderer, region);
  onLoad(0.95);
  const cityPipe = chain(
    city.scene,
    city.camera,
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

  const SITE = region.site;
  const B = city.base,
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
    const c = city.camera;
    c.position.copy(tmp);
    c.up.set(0, 1, 0);
    c.lookAt(tgt);
    c.fov = a[3] + (b[3] - a[3]) * t;
    if (tall) c.fov *= 1.28;
    c.updateProjectionMatrix();
  }

  // 달 장면의 카메라: 우주인 뒤 낮은 곳 → 어깨 너머로 떠올라 → 지구로 → 구름 속
  const moonAt = new THREE.Vector3(),
    eye = new THREE.Vector3(),
    aim = new THREE.Vector3();
  const RISE = (10.4 * Math.PI) / 180;
  moonAt.set(0, 0.3 + Math.sin(RISE) * EARTH.distance, -Math.cos(RISE) * EARTH.distance);
  function shot(v, intro, seconds) {
    const k = clamp(v / IN),
      lift = ss(0, 0.42, k),
      dive = ss(0.3, 1, k),
      c = hero.camera;
    // 지구까지 남은 거리를 로그로 줄여, 멀 때는 빠르고 닿을 때는 천천히
    const from = EARTH.distance,
      to = EARTH.radius * 1.035,
      left = from * (to / from) ** dive;
    eye.set(0, 0.3 + 2.7 * lift, 5.7 - 4.2 * lift + (1 - intro) * 0.9);
    aim.copy(moonAt).sub(eye).normalize();
    c.position.copy(eye).addScaledVector(aim, Math.max(0, from - left) * (dive > 0 ? 1 : 0));
    c.up.set(0, 1, 0);
    c.lookAt(moonAt);
    c.fov = (tall ? 58 : 40) + 12 * dive;
    c.near = dive > 0.05 ? 5 : 0.05;
    c.updateProjectionMatrix();
    hero.globe.position.copy(moonAt);
    // 한반도를 카메라 쪽으로: 북위 37.6°, 동경 127°
    hero.globe.rotation.set(0, 0, 0);
    hero.ball.rotation.set(0, 0, 0);
    const lon = (-(127 + 90) + 34 * (1 - dive)) * (Math.PI / 180),
      lat = (37.6 * dive + 8 * (1 - dive) + (RISE * 180) / Math.PI) * (Math.PI / 180);
    hero.ball.rotation.order = "XYZ";
    hero.ball.rotation.x = lat;
    hero.ball.rotation.y = lon;
    hero.spin.value = seconds * 0.0004;
    hero.detail.value = ss(0.55, 0.86, dive);
    hero.man.rotation.z = Math.sin(seconds * 0.7) * 0.004;
    hero.man.visible = hero.moon.visible = dive < 0.5;
  }

  const size = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    tall = w < h;
    renderer.setSize(w, h, false);
    for (const c of [hero.camera, city.camera]) {
      c.aspect = w / h;
      c.updateProjectionMatrix();
    }
  };
  const watch = new ResizeObserver(size);
  watch.observe(canvas);
  size();
  // 두 장면을 미리 한 번씩 그려 셰이더를 만들어 둠. 내려가는 도중에 멈칫하지 않게 함
  fly(0.7);
  await renderer.compileAsync(city.scene, city.camera);
  cityPipe.render();
  await breathe();
  shot(0, 0, 0);
  await renderer.compileAsync(hero.scene, hero.camera);
  heroPipe.render();
  await new Promise((done) => requestAnimationFrame(done));
  onLoad(1);
  return {
    // since: 로딩이 걷힌 뒤 지난 초(첫 장면이 천천히 밝아짐)
    draw(p, since, seconds) {
      fade.value = ss(0, 1.6, since);
      if (p < MID) {
        shot(p, ease(clamp(since / 4)), seconds);
        white.value = ss(MID - 0.05, MID - 0.004, p);
        whiteTint.value.set("#f6f2ea");
        renderer.toneMappingExposure = 1;
        heroPipe.render();
        return;
      }
      fly(p);
      white.value = Math.max(1 - ss(MID, MID + 0.045, p), ss(0.965, 0.998, p));
      whiteTint.value.set(p > 0.6 ? "#faf6ec" : "#f6f2ea");
      renderer.toneMappingExposure = 0.82;
      for (const s of city.clouds) {
        s.position.x = s.userData.x + ((seconds * 3) % 400);
        s.material.opacity =
          s.userData.op * ss(60, 420, s.position.distanceTo(city.camera.position));
      }
      city.scope.rotation.y = seconds * 0.12;
      // 가까이 가면 유리문이 양옆으로 열림
      const open = ss(0.925, 0.96, p);
      for (const l of city.leaves) l.position.x = l.userData.x * (1 + open * 0.94);
      cityPipe.render();
    },
    dispose() {
      watch.disconnect();
      for (const { scene } of [hero, city])
        scene.traverse((o) => {
          o.geometry?.dispose();
          for (const m of [o.material].flat()) m?.dispose();
        });
      renderer.dispose();
    },
  };
}
