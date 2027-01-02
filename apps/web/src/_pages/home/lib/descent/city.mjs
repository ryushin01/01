// 둘째 장면: 구름 위에서 광화문 일대로 내려와 옥상 망원경을 지나 1층 입구로. 건물·길·물은 OpenStreetMap, 지형은 공개 높이 자료.

import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import {
  attribute,
  cameraPosition,
  color,
  Fn,
  float,
  floor,
  fract,
  hash,
  mix,
  normalWorld,
  output,
  positionWorld,
  smoothstep,
  step,
  texture,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import * as THREE from "three/webgpu";
import { breathe, due } from "./breathe.mjs";
import { noiseTexture } from "./noise.mjs";

const S = 7000;
const rand = (i) => {
  const v = Math.sin(i * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * @param region 내려갈 지역(지도 자료와 매장 자리). shared/config/intro-region.ts에서 온다.
 */
export async function createCity(renderer, region) {
  const SITE = region.site;
  const scene = new THREE.Scene();
  const buf = await (await fetch(region.map)).arrayBuffer();
  const d = new DataView(buf);
  let o = 0;
  const [N, nb, nl, na] = [0, 4, 8, 12].map((i) => d.getUint32(i, true));
  o = 16;
  const H = new Float32Array(N * N);
  for (let i = 0; i < H.length; i++, o += 2) H[i] = d.getUint16(o, true) / 20;
  const ht = (x, z) => {
    const i = Math.min(N - 2, Math.max(0, ((x + S / 2) / S) * (N - 1))),
      j = Math.min(N - 2, Math.max(0, ((z + S / 2) / S) * (N - 1))),
      a = Math.floor(i),
      b = Math.floor(j),
      u = i - a,
      v = j - b;
    return (
      (H[b * N + a] * (1 - u) + H[b * N + a + 1] * u) * (1 - v) +
      (H[(b + 1) * N + a] * (1 - u) + H[(b + 1) * N + a + 1] * u) * v
    );
  };
  const pts = (n) => {
    const r = [];
    for (let i = 0; i < n; i++, o += 4)
      r.push([d.getInt16(o, true) / 8, d.getInt16(o + 2, true) / 8]);
    return r;
  };

  // 해 질 녘 빛
  const sunDir = new THREE.Vector3(-0.8, 0.36, 0.34).normalize(),
    base = ht(SITE.x, SITE.z);
  const sun = new THREE.DirectionalLight("#ffb877", 5.2);
  sun.position
    .copy(sunDir)
    .multiplyScalar(1500)
    .add(new THREE.Vector3(SITE.x, base, SITE.z));
  sun.target.position.set(SITE.x, base, SITE.z);
  scene.add(sun, sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -620;
  sc.right = sc.top = 620;
  sc.near = 200;
  sc.far = 3200;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 1.2;
  scene.add(new THREE.HemisphereLight("#8fb0e4", "#4a3d3a", 1.05));
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.25;

  // 멀수록 저녁 안개 빛으로
  const haze = Fn(([c]) => {
    const dist = positionWorld.sub(cameraPosition).length();
    const k = float(1).sub(dist.mul(-0.000095).exp()).mul(0.86);
    return mix(
      c,
      mix(
        vec3(0.36, 0.45, 0.62),
        vec3(0.86, 0.56, 0.36),
        smoothstep(
          -0.3,
          1,
          positionWorld
            .sub(cameraPosition)
            .normalize()
            .dot(vec3(sunDir.x, 0, sunDir.z)),
        ),
      ),
      k,
    );
  });
  const withHaze = (m) => {
    m.outputNode = vec4(haze(output.rgb), output.a);
    return m;
  };

  // 저녁 하늘: 해 쪽은 귤빛, 반대쪽은 남색
  {
    const v = positionWorld.sub(cameraPosition).normalize(),
      up = v.y.max(0),
      side = v
        .dot(vec3(sunDir.x, 0, sunDir.z).normalize())
        .mul(0.5)
        .add(0.5);
    const low = mix(vec3(0.5, 0.5, 0.66), vec3(1.5, 0.72, 0.34), side.pow(2)),
      high = vec3(0.1, 0.2, 0.44);
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(18000, 48, 32),
      new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false }),
    );
    sky.material.colorNode = mix(low, high, up.pow(0.55)).add(
      vec3(1.4, 0.7, 0.3).mul(
        v
          .dot(vec3(sunDir.x, 0.12, sunDir.z).normalize())
          .max(0)
          .pow(40),
      ),
    );
    sky.onBeforeRender = (_r, _sc2, c) => sky.position.copy(c.position);
    scene.add(sky);
  }
  // 땅
  const tg = new THREE.PlaneGeometry(S, S, N - 1, N - 1);
  tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position;
  for (let i = 0; i < tp.count; i++) tp.setY(i, H[i]);
  tg.computeVertexNormals();
  const nz = await noiseTexture(512, 8, 6, 21);
  const tm = withHaze(new THREE.MeshStandardNodeMaterial({ roughness: 1 }));
  const green = smoothstep(
      62,
      95,
      positionWorld.y.add(texture(nz, positionWorld.xz.mul(0.002)).r.mul(30)),
    ),
    leaf = texture(nz, positionWorld.xz.mul(0.0213))
      .r.mul(0.5)
      .add(texture(nz, positionWorld.zx.mul(0.0047)).r.mul(0.5))
      .mul(texture(nz, positionWorld.xz.mul(0.00113)).r.mul(0.7).add(0.65));
  tm.colorNode = mix(
    color("#6f6b69").mul(texture(nz, positionWorld.xz.mul(0.01)).r.mul(0.3).add(0.8)),
    mix(color("#25351f"), color("#5b6a38"), leaf),
    green,
  );
  const ground = new THREE.Mesh(tg, tm);
  ground.receiveShadow = true;
  scene.add(ground);
  // 지도 밖까지 이어지는 바닥
  const skirt = new THREE.Mesh(
    new THREE.RingGeometry(3300, 30000, 48),
    withHaze(new THREE.MeshStandardNodeMaterial({ color: "#777a72", roughness: 1 })),
  );
  skirt.rotation.x = -Math.PI / 2;
  skirt.position.y = 12;
  scene.add(skirt);

  // 건물: 벽과 지붕을 한 덩어리로 합친다. 창은 벽의 둘레 거리와 높이로 그린다
  const P = [],
    C = [],
    U = [];
  const paint = (list) => list.map((c) => new THREE.Color(c));
  // 외벽: 0 유리 커튼월, 1 창을 낸 벽, 2 가로띠 창, 3 세로 기둥
  const WALLS = [
      paint(["#5d6f7d", "#4f6472", "#6b7c84", "#47545f", "#75858c", "#566a66"]),
      paint([
        "#c9c3b8",
        "#b5afa6",
        "#d6d1c7",
        "#a39d95",
        "#bba994",
        "#8d8883",
        "#9c7d68",
        "#cfc8bb",
      ]),
      paint(["#d3d0ca", "#bcb9b3", "#a8a6a3", "#c6bcab", "#8f9296"]),
      paint(["#cbc5ba", "#b2aca3", "#98948f", "#7f7d7c", "#d8d4cb"]),
    ],
    tile = new THREE.Color("#33373b"),
    wood = new THREE.Color("#8c4a37"),
    flat = new THREE.Color("#96938e"),
    greenRoof = new THREE.Color("#47725a");
  const units = [];
  const tri = (a, b, c, col, ua, ub, uc) => {
    P.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) C.push(col.r, col.g, col.b);
    U.push(...ua, ...ub, ...uc);
  };
  for (let i = 0; i < nb; i++) {
    if (due()) await breathe();
    const n = d.getUint8(o),
      trad = d.getUint8(o + 1),
      h = d.getUint16(o + 2, true) / 20,
      g = d.getUint16(o + 4, true) / 20;
    o += 6;
    const r = pts(n),
      y0 = g - 4,
      y1 = g + h,
      pickKind = rand(i + 31),
      kind =
        h > 48
          ? pickKind < 0.62
            ? 0
            : 3
          : h > 22
            ? Math.floor(pickKind * 3.99)
            : pickKind < 0.75
              ? 1
              : 2,
      col = trad ? wood : WALLS[kind][Math.floor(rand(i) * WALLS[kind].length)],
      // 정수부는 건물 번호, 10으로 나눈 나머지는 외벽 종류
      id = Math.floor(rand(i + 9) * 90) * 10 + kind;
    let u = 0;
    for (let k = 0; k < n; k++) {
      const a = r[k],
        b = r[(k + 1) % n],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const A = [a[0], y0, a[1]],
        B = [b[0], y0, b[1]],
        A1 = [a[0], y1, a[1]],
        B1 = [b[0], y1, b[1]],
        m = trad ? -1 : id;
      tri(A, A1, B, col, [u, -4, m, h], [u, h, m, h], [u + l, -4, m, h]);
      tri(B, A1, B1, col, [u + l, -4, m, h], [u, h, m, h], [u + l, h, m, h]);
      u += l;
    }
    const no = [0, 0, -1, 0];
    if (trad) {
      const cx = r.reduce((s, q) => s + q[0], 0) / n,
        cz = r.reduce((s, q) => s + q[1], 0) / n,
        e = r.map((q) => [cx + (q[0] - cx) * 1.16, y1 - 0.5, cz + (q[1] - cz) * 1.16]),
        t = r.map((q) => [
          cx + (q[0] - cx) * 0.42,
          y1 + Math.max(2.6, h * 0.62),
          cz + (q[1] - cz) * 0.42,
        ]);
      for (let k = 0; k < n; k++) {
        const j = (k + 1) % n;
        tri(e[k], t[k], e[j], tile, no, no, no);
        tri(e[j], t[k], t[j], tile, no, no, no);
      }
      for (const f of THREE.ShapeUtils.triangulateShape(
        r.map((q) => new THREE.Vector2(q[0], q[1])),
        [],
      ))
        tri(t[f[0]], t[f[2]], t[f[1]], tile, no, no, no);
    } else {
      // 낮은 건물 절반쯤은 초록 방수 칠을 한 옥상(서울의 옥상)
      const c2 = (h < 24 && rand(i + 5) < 0.42 ? greenRoof : flat)
        .clone()
        .multiplyScalar(0.75 + rand(i + 3) * 0.4);
      const cx = r.reduce((q, v) => q + v[0], 0) / n,
        cz = r.reduce((q, v) => q + v[1], 0) / n,
        wide = Math.min(...r.map((q) => Math.hypot(q[0] - cx, q[1] - cz)));
      // 옥상 난간: 벽을 조금 더 올리고 안쪽 면을 둠
      if (wide > 4) {
        const inner = r.map((q) => [
            cx + (q[0] - cx) * (1 - 0.5 / wide),
            cz + (q[1] - cz) * (1 - 0.5 / wide),
          ]),
          rim = y1 + (h > 22 ? 1.5 : 0.9),
          edge = col.clone().multiplyScalar(0.92);
        for (let k = 0; k < n; k++) {
          const j = (k + 1) % n,
            A = [r[k][0], y1, r[k][1]],
            B = [r[j][0], y1, r[j][1]],
            A1 = [r[k][0], rim, r[k][1]],
            B1 = [r[j][0], rim, r[j][1]],
            C1 = [inner[k][0], rim, inner[k][1]],
            D1 = [inner[j][0], rim, inner[j][1]],
            C0 = [inner[k][0], y1, inner[k][1]],
            D0 = [inner[j][0], y1, inner[j][1]];
          tri(A, A1, B, edge, no, no, no);
          tri(B, A1, B1, edge, no, no, no);
          tri(A1, C1, B1, edge, no, no, no);
          tri(B1, C1, D1, edge, no, no, no);
          tri(C1, C0, D1, edge, no, no, no);
          tri(D1, C0, D0, edge, no, no, no);
        }
        // 승강기 탑과 냉방기
        const angle = Math.atan2(r[1][1] - r[0][1], r[1][0] - r[0][0]),
          near = Math.hypot(cx - SITE.x, cz - SITE.z) < 1700;
        if (near) {
          if (h > 14)
            units.push([cx, y1, cz, wide * 0.55, 3.6 + rand(i + 2) * 2, wide * 0.42, angle, 0]);
          const many = Math.min(9, Math.floor((wide * wide) / 34));
          for (let k = 0; k < many; k++) {
            const t = rand(i * 3 + k) * 6.283,
              q = wide * (0.5 + 0.28 * rand(i + k * 7));
            units.push([
              cx + Math.cos(t) * q,
              y1,
              cz + Math.sin(t) * q,
              1.4 + rand(k + i) * 1.8,
              1.1 + rand(k * 5 + i) * 1.2,
              1.3 + rand(k * 3 + i),
              angle,
              1,
            ]);
          }
        }
      }
      for (const f of THREE.ShapeUtils.triangulateShape(
        r.map((q) => new THREE.Vector2(q[0], q[1])),
        [],
      ))
        tri(
          [r[f[0]][0], y1, r[f[0]][1]],
          [r[f[2]][0], y1, r[f[2]][1]],
          [r[f[1]][0], y1, r[f[1]][1]],
          c2,
          no,
          no,
          no,
        );
    }
  }
  const bg = new THREE.BufferGeometry();
  bg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  bg.setAttribute("tint", new THREE.Float32BufferAttribute(C, 3));
  bg.setAttribute("wall", new THREE.Float32BufferAttribute(U, 4));
  bg.computeVertexNormals();
  const bm = withHaze(
      new THREE.MeshStandardNodeMaterial({ roughness: 0.75, side: THREE.DoubleSide }),
    ),
    W = attribute("wall", "vec4"),
    isWall = step(0, W.z),
    kind = W.z.mod(10),
    is = (n) => step(n - 0.5, kind).mul(step(kind, n + 0.5)),
    away = positionWorld.sub(cameraPosition).length(),
    // 멀리서는 창 무늬를 평균으로 풀어 자글거림을 없앰
    crisp = smoothstep(1500, 420, away),
    line = (v, from, to) => smoothstep(from, from + 0.03, v).mul(smoothstep(to + 0.03, to, v)),
    floorY = W.y.div(3.7),
    fy = fract(floorY),
    grid = (w) => fract(W.x.div(w)),
    glassWall = line(grid(1.5), 0.05, 0.95).mul(line(fy, 0.1, 0.96)),
    punched = line(grid(3.1), 0.2, 0.8).mul(line(fy, 0.3, 0.82)),
    ribbon = line(fy, 0.34, 0.8).mul(line(grid(1.9), 0.03, 0.97).mul(0.5).add(0.5)),
    fins = line(grid(2.3), 0.3, 0.96).mul(line(fy, 0.16, 0.94)),
    shop = step(W.y, 4.4)
      .mul(line(grid(5.2), 0.06, 0.94))
      .mul(line(W.y.div(4.4), 0.1, 0.78)),
    sharp = is(0)
      .mul(glassWall)
      .add(is(1).mul(punched))
      .add(is(2).mul(ribbon))
      .add(is(3).mul(fins)),
    mean = is(0).mul(0.78).add(is(1).mul(0.32)).add(is(2).mul(0.44)).add(is(3).mul(0.5)),
    above = step(4.4, W.y).mul(step(W.y, W.w.sub(1.1))),
    pane = mix(mean, sharp, crisp).mul(above).add(shop.mul(crisp)).mul(isWall).saturate(),
    room = floor(W.x.div(4.65)).add(floor(floorY).mul(57)).add(W.z.mul(13)),
    key = hash(room),
    tone = hash(room.add(7)),
    look = cameraPosition.sub(positionWorld).normalize(),
    facing = look.dot(normalWorld).abs(),
    mirror = facing.oneMinus().pow(3).mul(0.75).add(0.12),
    // 유리에 비친 하늘: 위는 푸르고 아래는 귤빛
    reflected = mix(
      vec3(0.62, 0.45, 0.33),
      vec3(0.3, 0.42, 0.6),
      look.negate().reflect(normalWorld).y.mul(0.5).add(0.5).saturate(),
    ),
    // 길바닥 가까이는 이웃 건물에 가려 어두움
    shadeLow = smoothstep(-2, 34, W.y).mul(0.42).add(0.58),
    stain = texture(nz, vec2(W.x.mul(0.013), W.y.mul(0.004)).add(W.z.mul(0.37)))
      .r.mul(0.3)
      .add(0.84),
    seamY = line(fy, 0.03, 0.99).mul(0.12).add(0.88);
  const solid = attribute("tint", "vec3").mul(
      mix(float(1), stain.mul(seamY).mul(shadeLow), isWall),
    ),
    pit = vec3(0.045, 0.06, 0.08).mul(tone.mul(0.7).add(0.65));
  bm.colorNode = mix(solid, mix(pit, attribute("tint", "vec3").mul(0.3), is(0).mul(0.7)), pane);
  bm.roughnessNode = mix(float(0.88), float(0.12), pane);
  bm.metalnessNode = pane.mul(0.1);
  bm.emissiveNode = reflected
    .mul(pane)
    .mul(mirror)
    .mul(shadeLow)
    .mul(is(0).mul(0.55).add(0.6))
    .add(
      mix(vec3(1, 0.66, 0.34), vec3(0.95, 0.9, 0.8), tone)
        .mul(pane)
        .mul(
          step(0.93, key)
            .mul(0.2)
            .mul(above)
            .add(step(W.y, 4.4).mul(step(0.35, key)).mul(0.6)),
        ),
    );
  const city = new THREE.Mesh(bg, bm);
  city.castShadow = city.receiveShadow = true;
  scene.add(city);

  await breathe();
  // 옥상 설비: 승강기 탑은 벽과 같은 색, 냉방기는 밝은 회색
  {
    const im = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
      withHaze(new THREE.MeshStandardNodeMaterial({ roughness: 0.8 })),
      units.length,
    );
    const m = new THREE.Matrix4(),
      e = new THREE.Euler(),
      qn = new THREE.Quaternion(),
      tint = new THREE.Color();
    units.forEach(([x, y, z, w, h, l, a, small], i) => {
      m.compose(
        new THREE.Vector3(x, y, z),
        qn.setFromEuler(e.set(0, -a, 0)),
        new THREE.Vector3(w, h, l),
      );
      im.setMatrixAt(i, m);
      im.setColorAt(i, tint.set(small ? "#c3c6c8" : "#aca69d").multiplyScalar(0.8 + rand(i) * 0.3));
    });
    im.castShadow = im.receiveShadow = true;
    scene.add(im);
  }

  await breathe();
  // 길과 물
  const rp = [],
    wp = [],
    lane = [],
    cars = [];
  for (let i = 0; i < nl; i++) {
    if (due()) await breathe();
    const n = d.getUint8(o),
      b = d.getUint8(o + 1);
    o += 2;
    const r = pts(n),
      w = (b & 127) / 2,
      out = b >> 7 ? wp : rp,
      lift = b >> 7 ? 0.9 : 0.5 + (b & 127) * 0.012;
    let run = 0;
    for (let k = 0; k < n - 1; k++) {
      const a = r[k],
        c = r[k + 1],
        l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (l < 0.1) continue;
      const seg = Math.max(1, Math.ceil(l / 30)),
        nx = (-(c[1] - a[1]) / l) * w,
        nzz = ((c[0] - a[0]) / l) * w;
      if (!(b >> 7) && w > 3.4 && Math.hypot(a[0] - SITE.x, a[1] - SITE.z) < 1500)
        for (let t = 6 + rand(i * 7 + k) * 20; t < l - 4; t += 9 + rand(i + k + t) * 34) {
          const side = rand(t + i) < 0.5 ? -1 : 1,
            off = side * w * (0.2 + 0.42 * Math.floor(rand(t * 3 + i) * 2)) * 0.9,
            x = a[0] + ((c[0] - a[0]) * t) / l + (-(c[1] - a[1]) / l) * off,
            z = a[1] + ((c[1] - a[1]) * t) / l + ((c[0] - a[0]) / l) * off;
          if (x > SITE.x - 125 && x < SITE.x + 40 && Math.abs(z - SITE.z) < 62) continue;
          cars.push([
            x,
            ht(x, z) + lift,
            z,
            Math.atan2(c[0] - a[0], c[1] - a[1]) + (side > 0 ? 0 : Math.PI),
            rand(t + k),
          ]);
        }
      for (let s = 0; s < seg; s++) {
        if (!(b >> 7)) {
          const m = run + (l * s) / seg,
            e = run + (l * (s + 1)) / seg;
          lane.push(-w, m, w, -w, e, w, w, m, w, w, m, w, -w, e, w, w, e, w);
        }
        const q = (t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t],
          m = q(s / seg),
          e = q((s + 1) / seg),
          ym = ht(...m) + lift,
          ye = ht(...e) + lift;
        out.push(
          m[0] - nx,
          ym,
          m[1] - nzz,
          e[0] - nx,
          ye,
          e[1] - nzz,
          m[0] + nx,
          ym,
          m[1] + nzz,
          m[0] + nx,
          ym,
          m[1] + nzz,
          e[0] - nx,
          ye,
          e[1] - nzz,
          e[0] + nx,
          ye,
          e[1] + nzz,
        );
      }
      run += l;
    }
  }
  const trees = [];
  const strip = (arr, mat) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, withHaze(mat));
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  const asphalt = new THREE.MeshStandardNodeMaterial({ roughness: 0.95, side: THREE.DoubleSide });
  const roads = strip(rp, asphalt);
  roads.geometry.setAttribute("lane", new THREE.Float32BufferAttribute(lane, 3));
  {
    const L = attribute("lane", "vec3"),
      across = L.x.abs(),
      half = L.z,
      main = step(3.4, half),
      clear = smoothstep(900, 260, positionWorld.sub(cameraPosition).length()),
      walk = step(half.sub(half.mul(0.16).min(2.6)), across).mul(step(2.2, half)),
      dash = step(fract(L.y.div(8)), 0.45),
      middle = smoothstep(0.28, 0.16, across),
      between = smoothstep(
        0.2,
        0.1,
        fract(across.div(3.2)).sub(0.5).abs().oneMinus().sub(0.5).mul(3.2),
      )
        .mul(dash)
        .mul(step(2, across)),
      worn = texture(nz, positionWorld.xz.mul(0.05)).r.mul(0.35).add(0.8);
    asphalt.colorNode = mix(
      mix(
        vec3(0.045, 0.047, 0.053).mul(worn),
        vec3(0.72, 0.5, 0.12),
        middle.mul(main).mul(clear).mul(0.7),
      ),
      vec3(0.6),
      between.mul(main).mul(clear).mul(0.55),
    );
    asphalt.colorNode = mix(asphalt.colorNode, vec3(0.3, 0.285, 0.27).mul(worn), walk);
  }
  await breathe();
  // 자동차: 차체와 유리
  {
    const shell = new THREE.BoxGeometry(1.8, 0.75, 4.4).translate(0, 0.65, 0),
      cabin = new THREE.BoxGeometry(1.55, 0.6, 2.3).translate(0, 1.3, -0.15),
      make = (g, mat) => {
        const im = new THREE.InstancedMesh(g, withHaze(mat), cars.length);
        im.castShadow = im.receiveShadow = true;
        scene.add(im);
        return im;
      },
      bodies = make(shell, new THREE.MeshStandardNodeMaterial({ roughness: 0.3, metalness: 0.2 })),
      tops = make(cabin, new THREE.MeshStandardNodeMaterial({ color: "#14181d", roughness: 0.15 })),
      m = new THREE.Matrix4(),
      hues = [
        "#e9e9e7",
        "#e9e9e7",
        "#1b1c1f",
        "#1b1c1f",
        "#8d9196",
        "#b9bcc0",
        "#2c3e5c",
        "#7c2420",
        "#d98a1f",
      ],
      c = new THREE.Color();
    cars.forEach(([x, y, z, a, k], i) => {
      m.makeRotationY(a).setPosition(x, y, z);
      bodies.setMatrixAt(i, m);
      tops.setMatrixAt(i, m);
      bodies.setColorAt(i, c.set(hues[Math.floor(k * hues.length)]));
    });
  }
  strip(
    wp,
    new THREE.MeshStandardNodeMaterial({
      color: "#35556b",
      roughness: 0.15,
      metalness: 0.4,
      side: THREE.DoubleSide,
    }),
  );
  const gp = [],
    lp = [];
  for (let i = 0; i < na; i++) {
    if (due()) await breathe();
    const n = d.getUint8(o),
      k = d.getUint8(o + 1);
    o += 2;
    const r = pts(n),
      out = k === 2 ? lp : gp;
    for (const t of THREE.ShapeUtils.triangulateShape(
      r.map((q) => new THREE.Vector2(q[0], q[1])),
      [],
    )) {
      if (k !== 2) {
        const [A, B, C] = t.map((j) => r[j]),
          size = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])) / 2;
        for (let q = 0; q < Math.min(160, size / 130); q++) {
          let u = rand(q * 3 + i * 17 + t[0]),
            v = rand(q * 5 + i * 11 + t[1]);
          if (u + v > 1) [u, v] = [1 - u, 1 - v];
          const x = A[0] + (B[0] - A[0]) * u + (C[0] - A[0]) * v,
            z = A[1] + (B[1] - A[1]) * u + (C[1] - A[1]) * v;
          if (Math.hypot(x - SITE.x, z - SITE.z) < 2200) trees.push([x, z]);
        }
      }
      for (const j of [t[0], t[2], t[1]])
        out.push(r[j][0], ht(r[j][0], r[j][1]) + (k === 2 ? 0.7 : 0.35), r[j][1]);
    }
  }
  strip(
    gp,
    new THREE.MeshStandardNodeMaterial({ color: "#4c5c33", roughness: 1, side: THREE.DoubleSide }),
  );
  strip(
    lp,
    new THREE.MeshStandardNodeMaterial({
      color: "#35556b",
      roughness: 0.12,
      metalness: 0.4,
      side: THREE.DoubleSide,
    }),
  );

  {
    const crown = new THREE.IcosahedronGeometry(1, 1),
      q = crown.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const k = 0.78 + 0.4 * rand(Math.round(q.getX(i) * 40 + q.getY(i) * 77 + q.getZ(i) * 131));
      q.setXYZ(i, q.getX(i) * k, q.getY(i) * k * 1.1, q.getZ(i) * k);
    }
    crown.computeVertexNormals();
    const im = new THREE.InstancedMesh(
        crown,
        withHaze(new THREE.MeshStandardNodeMaterial({ roughness: 1, flatShading: true })),
        trees.length,
      ),
      m = new THREE.Matrix4(),
      turn = new THREE.Quaternion(),
      c = new THREE.Color();
    trees.forEach(([x, z], i) => {
      const w = 2.6 + rand(i) * 2.6;
      turn.setFromEuler(new THREE.Euler(0, rand(i + 4) * 6.3, 0));
      m.compose(
        new THREE.Vector3(x, ht(x, z) + w * 1.1, z),
        turn,
        new THREE.Vector3(w, w * 1.15, w),
      );
      im.setMatrixAt(i, m);
      im.setColorAt(
        i,
        c.set(rand(i + 8) < 0.16 ? "#8a6a2c" : "#3d5228").multiplyScalar(0.75 + rand(i + 2) * 0.5),
      );
    });
    im.castShadow = im.receiveShadow = true;
    scene.add(im);
  }

  await breathe();
  // 매장 건물(모델은 파일로 갈아 끼울 수 있다). 옥상 가운데 설비는 지우고 망원경을 세운다
  const store = new THREE.Group();
  store.position.set(SITE.x, base + 0.3, SITE.z);
  store.rotation.y = SITE.turn;
  store.scale.setScalar(SITE.scale);
  scene.add(store);
  const loader = new GLTFLoader(),
    [office, tele] = await Promise.all([
      loader.loadAsync("/intro/store.glb"),
      loader.loadAsync("/intro/telescope.glb"),
    ]);
  const tl = new THREE.TextureLoader(),
    map = await tl.loadAsync("/intro/store-color.webp"),
    nm = await tl.loadAsync("/intro/store-normal.webp");
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, nm]) {
    t.flipY = false;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
  }
  const om = withHaze(
    new THREE.MeshStandardNodeMaterial({
      map,
      normalMap: nm,
      normalScale: new THREE.Vector2(0.2, 0.2),
      roughness: 0.42,
      metalness: 0.15,
      side: THREE.DoubleSide,
    }),
  );
  // 1층 실내 자리에 걸리는 건물 벽은 그리지 않는다
  om.maskNode = positionWorld.x
    .lessThan(SITE.x - 46)
    .or(positionWorld.x.greaterThan(SITE.x - 11))
    .or(positionWorld.z.sub(SITE.z).abs().greaterThan(13.4))
    .or(positionWorld.y.greaterThan(base + 10.7));
  office.scene.updateMatrixWorld(true);
  office.scene.traverse((m) => {
    if (!m.isMesh) return;
    const g = m.geometry.toNonIndexed();
    g.applyMatrix4(m.matrixWorld);
    const p2 = g.attributes.position,
      keep = [];
    for (let i = 0; i < p2.count; i += 3) {
      const ys = [0, 1, 2].map((k) => p2.getY(i + k)),
        lo = Math.min(...ys),
        hi = Math.max(...ys),
        x = Math.max(...[0, 1, 2].map((k) => Math.abs(p2.getX(i + k)))),
        z = Math.max(...[0, 1, 2].map((k) => Math.abs(p2.getZ(i + k))));
      if (lo > 52.65 && hi < 55.5 && x < 8.1 && z < 8.1 && !(lo > 53.25 && Math.max(x, z) > 8.15))
        continue;
      keep.push(i, i + 1, i + 2);
    }
    g.setIndex(keep);
    const mesh = new THREE.Mesh(g, om);
    mesh.castShadow = mesh.receiveShadow = true;
    store.add(mesh);
  });
  const scope = new THREE.Group();
  {
    const bx = new THREE.Box3().setFromObject(tele.scene),
      sz = bx.getSize(new THREE.Vector3()),
      k = 7.4 / sz.y,
      ce = bx.getCenter(new THREE.Vector3());
    tele.scene.scale.multiplyScalar(k);
    tele.scene.position.set(-ce.x * k, -bx.min.y * k, -ce.z * k);
  }
  scope.add(tele.scene);
  scope.position.y = 52.75;
  store.add(scope);
  tele.scene.traverse((m) => {
    if (m.isMesh) {
      const c = m.material.color.clone();
      m.material = withHaze(
        new THREE.MeshStandardNodeMaterial({
          color: c.multiplyScalar(1.1),
          roughness: 0.35,
          metalness: 0.35,
          side: THREE.DoubleSide,
        }),
      );
      m.castShadow = m.receiveShadow = true;
    }
  });

  await breathe();
  // 매장 앞 광장: 밝은 돌바닥과 가로수
  {
    const pv = withHaze(new THREE.MeshStandardNodeMaterial({ roughness: 0.75 })),
      t2 = fract(positionWorld.xz.div(vec2(3, 1.5))),
      seam = step(0.02, t2.x).mul(step(0.035, t2.y));
    pv.colorNode = mix(
      vec3(0.16),
      vec3(0.42, 0.39, 0.36).mul(
        hash(floor(positionWorld.x.div(3)).add(floor(positionWorld.z.div(1.5)).mul(91)))
          .mul(0.18)
          .add(0.9),
      ),
      seam,
    );
    const pl = new THREE.Mesh(new THREE.BoxGeometry(118, 0.5, 116), pv);
    pl.position.set(SITE.x - 70, base + 1.15 - 0.25, SITE.z);
    pl.receiveShadow = true;
    scene.add(pl);
    const leafM = withHaze(
      new THREE.MeshStandardNodeMaterial({ roughness: 0.8, side: THREE.DoubleSide }),
    );
    // 잎 한 장: 가운데가 접힌 마름모
    const leaf = new THREE.BufferGeometry();
    leaf.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [0, -1, 0, 0.62, 0, 0.16, 0, 1, 0, 0, -1, 0, 0, 1, 0, -0.62, 0, 0.16],
        3,
      ),
    );
    leaf.computeVertexNormals();
    const spots = [];
    for (const sz of [-1, 1])
      for (let k = 0; k < 8; k++)
        for (const off of [27, 47]) spots.push([SITE.x - 52 - k * 10, SITE.z + sz * off]);
    const n3 = 1100,
      im = new THREE.InstancedMesh(leaf, leafM, spots.length * n3),
      tr = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.1, 0.22, 5.4, 8),
        withHaze(new THREE.MeshStandardNodeMaterial({ color: "#4b3a2d", roughness: 1 })),
        spots.length * 6,
      ),
      mx = new THREE.Matrix4(),
      at = new THREE.Vector3(),
      turn = new THREE.Quaternion(),
      e = new THREE.Euler(),
      size = new THREE.Vector3(),
      hue = new THREE.Color();
    for (const [i, [x, z]] of spots.entries()) {
      if (due()) await breathe();
      const tall = 0.85 + rand(i * 9) * 0.35;
      // 줄기 하나와 가지 다섯
      for (let k = 0; k < 6; k++) {
        const a = k * 1.256 + i;
        turn.setFromEuler(e.set(k ? Math.cos(a) * 0.6 : 0, 0, k ? Math.sin(a) * 0.6 : 0));
        at.set(0, k ? 1.5 : 0, 0).applyQuaternion(turn);
        tr.setMatrixAt(
          i * 6 + k,
          mx.compose(
            at.set(x + at.x, base + (k ? 4.6 : 2.9 * tall) + at.y * tall, z + at.z),
            turn,
            size.set(k ? 0.45 : 1, k ? 0.6 : tall, k ? 0.45 : 1),
          ),
        );
      }
      for (let k = 0; k < n3; k++) {
        const q = i * n3 + k,
          // 잎은 여덟 뭉치로 나뉘어 사이가 비침
          g = k % 8,
          ga = g * 2.4 + i,
          gy = g / 7,
          gr = 1.55 * Math.sin(0.5 + gy * 2.2),
          u = rand(q) * 2 - 1,
          t = rand(q + 0.5) * 6.283,
          w = Math.sqrt(1 - u * u),
          r = 1.5 * Math.cbrt(0.25 + 0.75 * rand(q * 3 + 1));
        at.set(
          x + Math.cos(ga) * gr + Math.cos(t) * w * r,
          base + (5 + gy * 3.4 + u * r * 0.8) * tall,
          z + Math.sin(ga) * gr + Math.sin(t) * w * r,
        );
        turn.setFromEuler(e.set(rand(q + 11) * 6.3, rand(q + 23) * 6.3, rand(q + 37) * 6.3));
        im.setMatrixAt(q, mx.compose(at, turn, size.setScalar(0.17 + rand(q + 5) * 0.13)));
        im.setColorAt(
          q,
          hue
            .set(rand(i * 5) < 0.25 ? "#d9a520" : "#e08a2c")
            .offsetHSL((rand(q + 2) - 0.5) * 0.05, 0, (rand(q + 3) - 0.5) * 0.14),
        );
      }
    }
    for (const m of [im, tr]) {
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
    }
  }
  await breathe();
  // 1층 입구: 유리문·간판·실내는 새로 만든다. 방향은 세종대로 쪽(서쪽)
  const gate = new THREE.Group();
  gate.position.set(SITE.x - 41.5, base + 1.12, SITE.z);
  gate.rotation.y = -Math.PI / 2;
  scene.add(gate);
  const M = (c, r = 0.5, m = 0, e = 0) => {
    const q = new THREE.MeshStandardMaterial({
      color: c,
      roughness: r,
      metalness: m,
      side: THREE.DoubleSide,
    });
    if (e) {
      q.emissive.set(c);
      q.emissiveIntensity = e;
    }
    return q;
  };
  const box = (w, h, dd, x, y, z, m) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), m);
    b.position.set(x, y, z);
    b.castShadow = b.receiveShadow = true;
    gate.add(b);
    return b;
  };
  const stone = M("#16161a", 0.28, 0.2),
    cream = M("#f4efe4", 0.6),
    brass = M("#c79a4a", 0.25, 0.9);
  box(30, 1.6, 9, 0, 10.6, 0, stone);
  box(1.5, 10, 9, -14.25, 5, 0, stone);
  box(1.5, 10, 9, 14.25, 5, 0, stone);
  box(34, 0.24, 16, 0, 0.0, 3.5, M("#6d6a68", 0.7));
  box(27, 0.12, 30, 0, 0.16, -14, M("#e9e2d3", 0.25));
  box(27, 0.2, 30, 0, 9.7, -14, cream);
  box(0.2, 9.8, 30, -13.4, 4.9, -14, cream);
  box(0.2, 9.8, 30, 13.4, 4.9, -14, cream);
  box(27, 9.8, 0.2, 0, 4.9, -29, cream);
  box(30.2, 0.18, 0.2, 0, 9.72, 4.5, brass);
  const glass = new THREE.MeshPhysicalMaterial({
    color: "#bcd0d8",
    roughness: 0.05,
    metalness: 0.1,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pane2 = (w, h2, x, y, z) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h2, 0.06), glass);
    b.position.set(x, y, z);
    gate.add(b);
    return b;
  };
  for (const sx of [-1, 1]) {
    pane2(8.6, 9.4, sx * 9, 4.9, 3.6);
    for (const x of [4.7, 9, 13.3]) box(0.14, 9.6, 0.16, sx * x, 4.9, 3.6, brass);
  }
  pane2(9.2, 3.4, 0, 8, 3.6);
  box(9.4, 0.14, 0.16, 0, 6.2, 3.6, brass);
  const leaf2 = [-1, 1].map((sx) => {
    const q = new THREE.Group();
    const p3 = new THREE.Mesh(new THREE.BoxGeometry(4.5, 5.9, 0.07), glass);
    p3.position.y = 3.15;
    q.add(p3);
    for (const x of [-2.2, 2.2]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 5.9, 0.12), brass);
      b.position.set(x, 3.15, 0);
      q.add(b);
    }
    const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.9), brass);
    hd.position.set(-sx * 1.9, 3.1, 0.16);
    q.add(hd);
    q.position.set(sx * 2.3, 0, 3.45);
    q.userData.x = sx * 2.3;
    gate.add(q);
    return q;
  });
  // 간판: 원(0)과 비스듬한 막대(1)
  const lit = M("#fff4dd", 1, 0, 1.6);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.1, 12, 64), lit);
  ring.position.set(-0.9, 10.62, 4.62);
  gate.add(ring);
  const bar = new THREE.Shape();
  bar.moveTo(-0.16, -1.1);
  bar.lineTo(0.16, -0.96);
  bar.lineTo(0.16, 1.1);
  bar.lineTo(-0.16, 0.96);
  const bm2 = new THREE.Mesh(
    new THREE.ExtrudeGeometry(bar, { depth: 0.1, bevelEnabled: false }),
    lit,
  );
  bm2.position.set(0.95, 10.62, 4.58);
  gate.add(bm2);
  // 실내: 선반과 진열대, 안쪽 벽의 빛나는 원
  for (const sx of [-1, 1])
    for (let k = 0; k < 4; k++) {
      box(0.5, 5.4, 4.6, sx * 12.9, 3, -4.5 - k * 6, M("#d9cdb8", 0.6));
      for (let y = 0; y < 4; y++)
        box(0.75, 0.07, 4.4, sx * 12.5, 1 + y * 1.3, -4.5 - k * 6, M("#ffe3b0", 1, 0, 0.7));
    }
  const goods = ["#1b1b1f", "#8b2f2a", "#27405e", "#c79a4a", "#e8dfcf", "#566048"];
  for (let k = 0; k < 6; k++) {
    const z = -5 - (k % 3) * 7,
      x = k < 3 ? -5.6 : 5.6;
    box(2.6, 1.1, 2.6, x, 0.75, z, cream);
    const q = new THREE.Mesh(
      k % 2
        ? new THREE.TorusGeometry(0.5, 0.11, 16, 48)
        : new THREE.CapsuleGeometry(0.24, 0.8, 8, 20),
      M(goods[k], 0.3, 0.5),
    );
    q.position.set(x, 2.0, z);
    gate.add(q);
  }
  const halo = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.09, 12, 96), M("#fff1d2", 1, 0, 2));
  halo.position.set(0, 5, -28.7);
  gate.add(halo);
  for (const z of [0, -10, -21]) {
    const l = new THREE.PointLight("#ffd9a3", 70, 40, 1.6);
    l.position.set(0, 8, z);
    gate.add(l);
  }

  await breathe();
  // 구름
  const cloudTex = await Promise.all([0, 1, 2, 3].map((s) => puff(256, s))),
    clouds = [];
  const group = new THREE.Group();
  scene.add(group);
  const add = (x, y, z, size, op, s) => {
    const m = new THREE.SpriteMaterial({
      map: cloudTex[s % 4],
      transparent: true,
      depthWrite: false,
      opacity: op,
      fog: false,
    });
    m.rotation = (rand(s * 3.3) - 0.5) * 1.1;
    const sp = new THREE.Sprite(m);
    sp.position.set(x, y, z);
    sp.scale.set(size, size * (0.7 + rand(s) * 0.2), 1);
    sp.userData = { op, x };
    group.add(sp);
    clouds.push(sp);
  };
  for (let c = 0; c < 62; c++) {
    const a = rand(c) * 6.283,
      r = 260 + rand(c + 50) * 2700,
      cx = Math.cos(a) * r,
      cz = Math.sin(a) * r,
      cy = 1050 + rand(c + 99) * 750,
      big = 200 + rand(c + 7) * 300;
    for (let k = 0; k < 7; k++)
      add(
        cx + (rand(c * 9 + k) - 0.5) * big * 1.8,
        cy + (rand(c * 5 + k) - 0.4) * big * 0.4,
        cz + (rand(c * 3 + k) - 0.5) * big * 1.3,
        big * (0.6 + rand(c + k * 11) * 0.8),
        0.62,
        c * 7 + k,
      );
  }
  // 카메라가 뚫고 지나는 얇은 구름
  for (let k = 0; k < 16; k++)
    add(
      SITE.x + (rand(k + 300) - 0.5) * 900,
      1250 + k * 55,
      SITE.z + 200 + (rand(k + 400) - 0.5) * 900,
      620,
      0.4,
      900 + k,
    );

  const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 40000);
  return {
    scene,
    camera,
    gate,
    leaves: leaf2,
    store,
    scope,
    clouds,
    base,
    sunDir,
    haze,
    ht,
    city,
    sun,
  };
}

async function puff(n, s) {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const g = c.getContext("2d"),
    id = g.createImageData(n, n);
  const t = (await noiseTexture(n, 4, 6, 40 + s)).image.data;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4,
        u = x / n - 0.5,
        v = y / n - 0.5,
        r = Math.hypot(u, v * 1.15) * 2,
        k = t[i] / 255,
        a = Math.max(0, Math.min(1, (1 - r) * 1.9 - 0.75 + (k - 0.42) * 1.9)),
        l = Math.max(0, Math.min(1, 0.62 - v * 0.9 + (k - 0.5) * 0.7 - u * 0.35));
      id.data[i] = 150 + 105 * l;
      id.data[i + 1] = 148 + 88 * l;
      id.data[i + 2] = 168 + 52 * l;
      id.data[i + 3] = 255 * a ** 1.25 * Math.max(0, 1 - Math.max(0, r - 0.82) * 6);
    }
  g.putImageData(id, 0, 0);
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}
