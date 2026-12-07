/**
 * 상품 3D 모형. 실제 판매 제품 사진에서 본 형태·비율·재질을 수식으로 다시 만든다.
 * 모든 모형은 "standing"(선글라스·반지) 또는 "flatlay"(슈트·넥타이·팔찌·목걸이)로 놓인다.
 */
import type { RenderSpec } from "@01/catalog";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  grenadineBump,
  metal,
  ridgeBump,
  seeded,
  silkMap,
  stone,
  tortoiseMap,
  twillBump,
  woolMap,
} from "./materials";

/**
 * 만든 모형: three.js 물체 묶음과, 카메라가 맞춰 볼 범위
 */
export interface Model {
  group: THREE.Group;
  pose: "standing" | "flatlay";
}

// 렌더 값 가운데 한 종류만 골라내는 타입 도우미. 예: Spec<"rings">
type Spec<K extends RenderSpec["kind"]> = Extract<RenderSpec, { kind: K }>;

// ───────────────────────── 도우미 ─────────────────────────

/** 꼭짓점과 모서리 반지름으로 둥근 다각형 경로를 만든다(시계 반대 방향). */
function roundedPolygon(
  points: Array<[number, number, number]>,
  path: THREE.Path | THREE.Shape,
): void {
  const count = points.length;
  for (let index = 0; index < count; index += 1) {
    const [x, y, radius] = points[index] ?? [0, 0, 0];
    const [px, py] = points[(index - 1 + count) % count] ?? [0, 0, 0];
    const [nx, ny] = points[(index + 1) % count] ?? [0, 0, 0];
    const toPrev = new THREE.Vector2(px - x, py - y);
    const toNext = new THREE.Vector2(nx - x, ny - y);
    const r = Math.min(radius, toPrev.length() / 2, toNext.length() / 2);
    const start = new THREE.Vector2(x, y).add(toPrev.normalize().multiplyScalar(r));
    const end = new THREE.Vector2(x, y).add(toNext.normalize().multiplyScalar(r));
    if (index === 0) path.moveTo(start.x, start.y);
    else path.lineTo(start.x, start.y);
    path.quadraticCurveTo(x, y, end.x, end.y);
  }
  path.closePath();
}

/**
 * 점들을 부드러운 곡선으로 이은 도형
 */
function smoothShape(points: Array<[number, number]>): THREE.Shape {
  const shape = new THREE.Shape();
  const curve = new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const sampled = curve.getPoints(points.length * 12);
  shape.setFromPoints(sampled);
  return shape;
}

/**
 * 점들을 직선으로 이은 도형
 */
function polygonShape(points: Array<[number, number]>): THREE.Shape {
  return new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
}

/**
 * 점들을 좌우로 뒤집는다(오른쪽 절반을 만들어 왼쪽에 다시 쓸 때).
 */
function mirrorX(points: Array<[number, number]>): Array<[number, number]> {
  return points.map(([x, y]) => [-x, y] as [number, number]).reverse();
}

/**
 * 평면 도형을 두께만큼 밀어 올려 입체로 만든다(압출).
 */
function extrude(
  shape: THREE.Shape | THREE.Shape[],
  depth: number,
  bevel: number,
  segments = 4,
): THREE.ExtrudeGeometry {
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: segments,
    curveSegments: 48,
  });
}

/**
 * 도형 + 재질 = 메시. 그림자를 드리우고 받게 한다.
 */
function mesh(geometry: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh {
  const result = new THREE.Mesh(geometry, material);
  result.castShadow = true;
  result.receiveShadow = true;
  return result;
}

// ───────────────────────── 선글라스 ─────────────────────────

/** 렌즈 모양(오른쪽 눈, 가운데가 원점). inflate만큼 바깥으로 키운 테 윤곽도 같은 함수로 만든다. */
function lensOutline(
  shape: Spec<"sunglasses">["shape"],
  inflate: number,
  path: THREE.Path | THREE.Shape,
): void {
  const i = inflate;
  switch (shape) {
    case "square": {
      // 윗선이 일자로 떨어지는 넓은 사각(플랫바). 아래 모서리만 둥글고 살짝 좁아진다.
      const w = 0.3 + i;
      const h = 0.175 + i;
      roundedPolygon(
        [
          [-w, h, 0.035 + i * 0.5],
          [-w * 0.95, -h, 0.1 + i],
          [w * 0.97, -h * 0.98, 0.1 + i],
          [w, h, 0.035 + i * 0.5],
        ],
        path,
      );
      return;
    }
    case "cat": {
      const w = 0.28 + i;
      const h = 0.19 + i;
      roundedPolygon(
        [
          [-w * 0.92, h * 0.78, 0.09 + i],
          [-w * 0.84, -h, 0.16 + i],
          [w * 0.82, -h * 0.98, 0.18 + i],
          [w * 1.06, h * 1.28, 0.025 + i * 0.4],
        ],
        path,
      );
      return;
    }
    case "round": {
      const r = 0.235 + i;
      path.absellipse(0, 0, r, r, 0, Math.PI * 2, false, 0);
      return;
    }
    case "oval": {
      path.absellipse(0, 0, 0.25 + i, 0.165 + i, 0, Math.PI * 2, false, 0);
      return;
    }
    case "rect": {
      const w = 0.275 + i;
      const h = 0.15 + i;
      roundedPolygon(
        [
          [-w, h, 0.05 + i],
          [-w, -h * 0.9, 0.07 + i],
          [w, -h, 0.07 + i],
          [w, h, 0.05 + i],
        ],
        path,
      );
      return;
    }
    case "shield":
      return;
  }
}

/**
 * 아세테이트 테의 재질(대모 무늬, 투명 아세테이트는 빛이 통과한다)
 */
function acetate(spec: Spec<"sunglasses">, seed: number): THREE.MeshPhysicalMaterial {
  const base = {
    color: spec.frame,
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.1,
  };
  if (spec.frameClarity > 0.3) {
    return new THREE.MeshPhysicalMaterial({
      ...base,
      transmission: spec.frameClarity,
      thickness: 0.25,
      ior: 1.49,
      attenuationColor: new THREE.Color(spec.frame),
      attenuationDistance: 0.6,
    });
  }
  if (spec.frameClarity > 0.05) {
    return new THREE.MeshPhysicalMaterial({
      ...base,
      color: "#ffffff",
      map: tortoiseMap(spec.frame, seed),
    });
  }
  return new THREE.MeshPhysicalMaterial(base);
}

/**
 * 렌즈 재질(짙은 색 유리, 표면 반사)
 */
function lensMaterial(color: string): THREE.MeshPhysicalMaterial {
  const tone = new THREE.Color(color);
  const hsl = { h: 0, s: 0, l: 0 };
  tone.getHSL(hsl);
  const mirror = hsl.s > 0.4 && hsl.h > 0.5 && hsl.h < 0.7;
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: mirror ? 0.85 : 0.05,
    roughness: 0.02,
    transparent: true,
    opacity: mirror ? 0.98 : 0.97,
    clearcoat: 1,
    clearcoatRoughness: 0,
    envMapIntensity: mirror ? 1.8 : 1.4,
    iridescence: mirror ? 0.8 : 0,
  });
}

/**
 * 선글라스 모형: 렌즈 윤곽을 테 두께만큼 키운 윤곽에서 렌즈를 빼 테를 만들고, 렌즈·브리지·다리·금속 장식을 붙인다.
 */
function buildSunglasses(spec: Spec<"sunglasses">, seed: number): Model {
  const group = new THREE.Group();
  const isMetal = spec.thickness < 0.8;
  const frameMaterial = isMetal
    ? metal(spec.accent === "gold" ? "gold" : "silver", 0.2)
    : acetate(spec, seed);
  if (isMetal) frameMaterial.color = new THREE.Color(spec.frame);
  const accentMaterial = metal(spec.accent);
  const glass = lensMaterial(spec.lens);
  const rim = isMetal ? 0.022 : 0.045 * spec.thickness;
  const depth = isMetal ? 0.03 : 0.07 * spec.thickness;
  const front = new THREE.Group();
  group.add(front);
  let hingeX = 0;
  let hingeY = 0;

  if (spec.shape === "shield") {
    // 두 렌즈가 하나로 이어진 실드: 굵은 윗바 + 한 장짜리 렌즈
    const lensPoints: Array<[number, number]> = [
      [-0.7, 0.2],
      [-0.72, -0.02],
      [-0.6, -0.2],
      [-0.3, -0.24],
      [-0.1, -0.12],
      [0, -0.06],
      [0.1, -0.12],
      [0.3, -0.24],
      [0.6, -0.2],
      [0.72, -0.02],
      [0.7, 0.2],
    ];
    const lensShape = smoothShape(lensPoints);
    const lens = mesh(extrude(lensShape, 0.012, 0.004, 2), glass);
    lens.position.z = depth * 0.35;
    front.add(lens);
    const bar = new THREE.Shape();
    roundedPolygon(
      [
        [-0.76, 0.3, 0.06],
        [-0.76, 0.14, 0.05],
        [0.76, 0.14, 0.05],
        [0.76, 0.3, 0.06],
      ],
      bar,
    );
    front.add(mesh(extrude(bar, depth, 0.016), frameMaterial));
    hingeX = 0.74;
    hingeY = 0.2;
  } else {
    const halfWidth = spec.shape === "round" ? 0.235 : spec.shape === "square" ? 0.3 : 0.275;
    const centerX = 0.1 + halfWidth;
    for (const side of [1, -1]) {
      const outer = new THREE.Shape();
      lensOutline(spec.shape, rim + (spec.shape === "square" ? 0.012 : 0), outer);
      const hole = new THREE.Path();
      lensOutline(spec.shape, 0, hole);
      outer.holes.push(hole);
      const rimMesh = mesh(extrude(outer, depth, isMetal ? 0.008 : 0.016), frameMaterial);
      rimMesh.position.x = side * centerX;
      rimMesh.scale.x = side;
      front.add(rimMesh);
      const lensShape = new THREE.Shape();
      lensOutline(spec.shape, 0.006, lensShape);
      const lens = mesh(extrude(lensShape, 0.01, 0.004, 2), glass);
      lens.position.set(side * centerX, 0, depth * 0.4);
      lens.scale.x = side;
      front.add(lens);
    }
    // 브리지
    const bridge = new THREE.Shape();
    const top = spec.shape === "round" ? 0.08 : 0.17;
    roundedPolygon(
      [
        [-0.14, top + 0.04, 0.02],
        [-0.14, top - (isMetal ? 0.03 : 0.07), 0.03],
        [0.14, top - (isMetal ? 0.03 : 0.07), 0.03],
        [0.14, top + 0.04, 0.02],
      ],
      bridge,
    );
    front.add(mesh(extrude(bridge, depth * 0.9, isMetal ? 0.006 : 0.012), frameMaterial));
    hingeX = centerX + halfWidth + rim * 0.6;
    hingeY = spec.shape === "cat" ? 0.18 : spec.shape === "round" ? 0.06 : 0.14;
    if (isMetal) {
      // 코받침
      for (const side of [1, -1]) {
        const pad = mesh(
          new THREE.SphereGeometry(0.035, 24, 16),
          new THREE.MeshPhysicalMaterial({
            color: "#f4f4f4",
            transmission: 0.7,
            roughness: 0.2,
            thickness: 0.05,
          }),
        );
        pad.scale.set(0.6, 1, 0.4);
        pad.position.set(side * 0.13, -0.06, -0.05);
        front.add(pad);
      }
    } else {
      // 앞면 모서리의 금속 핀 장식
      for (const side of [1, -1]) {
        const pin = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 20), accentMaterial);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(side * (hingeX - 0.045), hingeY + 0.02, depth + 0.02);
        front.add(pin);
      }
    }
  }

  // 다리(템플): 뒤로 뻗다가 끝에서 살짝 아래로 꺾인다.
  for (const side of [1, -1]) {
    const temple = new THREE.Group();
    const width = isMetal ? 0.018 : 0.045 * spec.thickness;
    const height = isMetal ? 0.03 : 0.07 * spec.thickness;
    const arm = mesh(
      new RoundedBoxGeometry(width, height, 1.25, 3, width * 0.45),
      isMetal ? frameMaterial : frameMaterial,
    );
    arm.position.z = -0.62;
    temple.add(arm);
    const tip = mesh(
      new RoundedBoxGeometry(width, height * 0.9, 0.3, 3, width * 0.45),
      frameMaterial,
    );
    tip.position.set(0, -0.08, -1.32);
    tip.rotation.x = -0.55;
    temple.add(tip);
    if (!isMetal) {
      const plate = mesh(
        new RoundedBoxGeometry(0.012, height * 0.45, 0.2, 2, 0.005),
        accentMaterial,
      );
      plate.position.set(side * (width / 2 + 0.004), 0, -0.14);
      temple.add(plate);
    }
    temple.position.set(side * hingeX, hingeY, 0);
    // 다리를 살짝 벌려 놓는다.
    temple.rotation.y = side * 0.1;
    group.add(temple);
  }
  return { group, pose: "standing" };
}

// ───────────────────────── 슈트(플랫레이) ─────────────────────────

/**
 * 슈트 모형(평평하게 놓은 모습): 몸판·라펠·소매·단추·포켓을 원단 무늬 텍스처로 만든다.
 */
function buildSuit(spec: Spec<"suits">, seed: number): Model {
  const group = new THREE.Group();
  const map = woolMap(spec.cloth, spec.pattern, spec.patternColor, seed);
  map.repeat.set(0.32, 0.32);
  const bump = twillBump(seed, 3);
  bump.repeat.set(1.6, 1.6);
  const cloth = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    map,
    bumpMap: bump,
    bumpScale: 0.6,
    roughness: 0.88,
    sheen: 0.12,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color(spec.cloth).offsetHSL(0, 0, 0.25),
  });
  const satin = new THREE.MeshPhysicalMaterial({
    color: spec.cloth,
    roughness: 0.3,
    sheen: 1,
    sheenRoughness: 0.25,
    sheenColor: new THREE.Color("#8a8a99"),
    clearcoat: 0.2,
  });
  const lapelMaterial = spec.lapel === "shawl" ? satin : cloth;
  const shirt = new THREE.MeshPhysicalMaterial({
    color: "#f6f5f1",
    roughness: 0.7,
    sheen: 0.2,
    bumpMap: twillBump(seed + 3, 2),
    bumpScale: 0.25,
  });
  const horn = new THREE.MeshPhysicalMaterial({
    color: "#16110d",
    roughness: 0.45,
    clearcoat: 0.3,
    envMapIntensity: 0.4,
  });

  const isDouble = spec.buttons === 6;
  const vBottom = isDouble ? 0.35 : spec.buttons === 1 ? -0.35 : -0.55;

  // 몸판(양쪽을 한 윤곽으로)
  const bodyRight: Array<[number, number]> = [
    [0.55, 3.45],
    [1.98, 3.05],
    [1.92, 2.2],
    [1.66, 0.5],
    [1.72, -1.4],
    [1.84, -2.85],
    [0.62, -3.02],
    [0.2, -3.12],
    [0, -2.7],
  ];
  const bodyPoints: Array<[number, number]> = [
    [0, 3.32],
    ...bodyRight,
    ...mirrorX(bodyRight).slice(1),
  ];
  const body = mesh(extrude(polygonShape(bodyPoints), 0.12, 0.09, 6), cloth);
  group.add(body);

  // 소매(몸판 위에 얹힘)
  for (const side of [1, -1]) {
    const sleevePoints: Array<[number, number]> = [
      [1.95, 3.08],
      [2.4, 2.86],
      [2.72, 1.6],
      [2.88, -1.25],
      [2.08, -1.38],
      [1.98, 0.4],
      [1.82, 2.3],
    ];
    const sleeve = mesh(extrude(polygonShape(sleevePoints), 0.1, 0.09, 6), cloth);
    sleeve.position.z = 0.1;
    sleeve.scale.x = side;
    group.add(sleeve);
    // 소매 단추 4개
    for (let index = 0; index < 4; index += 1) {
      const button = mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 24), horn);
      button.rotation.x = Math.PI / 2;
      button.position.set(side * (2.62 + index * 0.055), -0.92 - index * 0.06, 0.34);
      group.add(button);
    }
  }

  // 셔츠 V와 칼라
  const shirtShape = polygonShape([
    [-0.62, 3.45],
    [0, vBottom - 0.05],
    [0.62, 3.45],
    [0, 3.25],
  ]);
  const shirtMesh = mesh(extrude(shirtShape, 0.05, 0.03, 3), shirt);
  shirtMesh.position.z = 0.2;
  group.add(shirtMesh);
  // 셔츠 위 무지 넥타이(어두운 슈트에는 은회색, 밝은 슈트에는 네이비)
  const light = new THREE.Color(spec.cloth).getHSL({ h: 0, s: 0, l: 0 }).l > 0.4;
  const tieMaterial = new THREE.MeshPhysicalMaterial({
    color: spec.lapel === "shawl" ? "#0b0b0d" : light ? "#1d2747" : "#7d828c",
    roughness: 0.4,
    sheen: 0.6,
    sheenColor: new THREE.Color("#c9ccd6"),
    bumpMap: twillBump(seed + 5, 2),
    bumpScale: 0.3,
  });
  if (spec.lapel === "shawl") {
    // 턱시도: 나비넥타이
    for (const side of [1, -1]) {
      const wing = mesh(
        extrude(
          polygonShape([
            [0.04, 3.12],
            [0.42, 3.3],
            [0.42, 2.86],
            [0.04, 3.02],
          ]),
          0.06,
          0.05,
          4,
        ),
        tieMaterial,
      );
      wing.scale.x = side;
      wing.position.z = 0.27;
      group.add(wing);
    }
  } else {
    const tie = mesh(
      extrude(
        polygonShape([
          [-0.13, 3.18],
          [0.13, 3.18],
          [0.09, 2.86],
          [0.24, vBottom - 0.6],
          [-0.24, vBottom - 0.6],
          [-0.09, 2.86],
        ]),
        0.05,
        0.04,
        4,
      ),
      tieMaterial,
    );
    tie.position.z = 0.26;
    group.add(tie);
  }
  for (const side of [1, -1]) {
    const collar = mesh(
      extrude(
        polygonShape([
          [0.05, 3.28],
          [0.5, 3.5],
          [0.28, 2.82],
        ]),
        0.04,
        0.025,
        3,
      ),
      shirt,
    );
    collar.scale.x = side;
    collar.position.z = 0.31;
    group.add(collar);
  }

  // 라펠과 칼라(노치·피크·숄)
  for (const side of [1, -1]) {
    let lapel: Array<[number, number]>;
    if (spec.lapel === "notch") {
      lapel = [
        [0.02, vBottom],
        [1.18, 2.32],
        [0.98, 2.6],
        [0.66, 2.6],
        [0.12, vBottom + 0.4],
      ];
    } else if (spec.lapel === "peak") {
      lapel = [
        [0.02, vBottom],
        [1.22, 2.42],
        [1.32, 2.98],
        [0.96, 2.66],
        [0.66, 2.62],
        [0.12, vBottom + 0.4],
      ];
    } else {
      lapel = [
        [0.02, vBottom],
        [0.75, 1.1],
        [1.06, 2.3],
        [0.98, 3.0],
        [0.55, 3.6],
        [0.05, 3.66],
        [0.05, 3.44],
        [0.46, 3.36],
        [0.66, 2.6],
        [0.12, vBottom + 0.4],
      ];
    }
    const lapelMesh = mesh(
      extrude(spec.lapel === "shawl" ? smoothShape(lapel) : polygonShape(lapel), 0.05, 0.05, 5),
      lapelMaterial,
    );
    lapelMesh.scale.x = side;
    lapelMesh.position.z = 0.3;
    group.add(lapelMesh);
    if (spec.lapel !== "shawl") {
      const collar = mesh(
        extrude(
          polygonShape([
            [0.62, 2.64],
            [1.0, 2.72],
            [0.84, 3.2],
            [0.38, 3.62],
            [0.02, 3.64],
            [0.02, 3.44],
            [0.45, 3.36],
          ]),
          0.05,
          0.05,
          5,
        ),
        cloth,
      );
      collar.scale.x = side;
      collar.position.z = 0.3;
      group.add(collar);
    }
  }

  // 단추
  const buttonPositions: Array<[number, number]> = isDouble
    ? [
        [-0.5, vBottom - 0.15],
        [0.5, vBottom - 0.15],
        [-0.5, vBottom - 0.95],
        [0.5, vBottom - 0.95],
        [-0.5, vBottom - 1.75],
        [0.5, vBottom - 1.75],
      ]
    : spec.buttons === 1
      ? [[-0.06, vBottom - 0.2]]
      : [
          [-0.06, vBottom - 0.2],
          [-0.06, vBottom - 1.15],
        ];
  for (const [x, y] of buttonPositions) {
    const button = mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.05, 32),
      spec.lapel === "shawl" ? satin : horn,
    );
    button.rotation.x = Math.PI / 2;
    button.position.set(x, y, 0.3);
    group.add(button);
    const ring = mesh(new THREE.TorusGeometry(0.095, 0.012, 8, 32), horn);
    ring.position.set(x, y, 0.33);
    group.add(ring);
  }

  // 가슴 웰트 포켓과 허리 플랩 포켓
  const welt = mesh(new RoundedBoxGeometry(0.62, 0.13, 0.05, 2, 0.02), cloth);
  welt.position.set(1.15, 1.55, 0.25);
  welt.rotation.z = 0.08;
  group.add(welt);
  for (const side of [1, -1]) {
    const flap = mesh(new RoundedBoxGeometry(0.95, 0.32, 0.05, 2, 0.02), cloth);
    flap.position.set(side * 1.12, -1.6, 0.25);
    flap.rotation.z = side * -0.05;
    group.add(flap);
  }
  return { group, pose: "flatlay" };
}

// ───────────────────────── 넥타이(플랫레이) ─────────────────────────

/**
 * 넥타이 모형(평평하게 놓은 모습): 매듭과 대검·소검
 */
function buildTie(spec: Spec<"ties">, seed: number): Model {
  const group = new THREE.Group();
  const scale = spec.width / 8;
  const map = silkMap(spec.base, spec.pattern, spec.accent, seed);
  map.repeat.set(0.55, 0.55);
  const isSatin = spec.pattern === "solid" && spec.width < 7;
  const material = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    map,
    roughness: isSatin ? 0.28 : 0.48,
    sheen: 0.8,
    sheenRoughness: isSatin ? 0.2 : 0.45,
    sheenColor: new THREE.Color(spec.base).offsetHSL(0, -0.1, 0.3),
    bumpMap: spec.pattern === "grenadine" ? grenadineBump(seed) : twillBump(seed, 2),
    bumpScale: spec.pattern === "grenadine" ? 1.2 : 0.3,
    anisotropy: isSatin ? 0.6 : 0.2,
    clearcoat: isSatin ? 0.3 : 0,
  });
  if (spec.pattern === "grenadine") {
    const bump = material.bumpMap;
    if (bump) bump.repeat.set(0.55, 0.55);
  }
  const w = 0.43 * scale;
  const blade = polygonShape([
    [-0.15 * scale, 2.6],
    [-w, -3.05],
    [0, -3.5],
    [w, -3.05],
    [0.15 * scale, 2.6],
  ]);
  group.add(mesh(extrude(blade, 0.06, 0.06, 6), material));
  // 매듭: 위가 넓은 사다리꼴에 가운데 딤플
  const knot = new THREE.Shape();
  roundedPolygon(
    [
      [-0.36 * scale, 3.3, 0.08],
      [-0.2 * scale, 2.58, 0.06],
      [0.2 * scale, 2.58, 0.06],
      [0.36 * scale, 3.3, 0.08],
    ],
    knot,
  );
  const knotMesh = mesh(extrude(knot, 0.12, 0.1, 6), material);
  knotMesh.position.z = 0.06;
  group.add(knotMesh);
  // 매듭 아래 딤플(가운데 오목한 주름)
  const dimple = mesh(
    extrude(
      polygonShape([
        [-0.02, 2.55],
        [0.02, 2.55],
        [0.05, 1.7],
        [0, 1.55],
        [-0.05, 1.7],
      ]),
      0.02,
      0.02,
      2,
    ),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(spec.base).multiplyScalar(0.55),
      transparent: true,
      opacity: 0.55,
    }),
  );
  dimple.position.z = 0.1;
  group.add(dimple);
  // 날을 살짝 S자로 휘게 한다.
  group.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      const position = object.geometry.getAttribute("position");
      for (let index = 0; index < position.count; index += 1) {
        const y = position.getY(index);
        position.setX(index, position.getX(index) + Math.sin((y + 3.5) * 0.45) * 0.18);
      }
      position.needsUpdate = true;
      object.geometry.computeVertexNormals();
    }
  });
  group.rotation.z = -0.22;
  return { group, pose: "flatlay" };
}

// ───────────────────────── 체인 공통 ─────────────────────────

// 체인 고리의 종류
type LinkStyle = "curb" | "cable" | "box" | "link";

/** 곡선을 따라 고리를 놓는다. sizeAt(t)로 고리 크기를 바꿀 수 있다(그래듀에이티드). */
function chainAlong(
  curve: THREE.Curve<THREE.Vector3>,
  style: LinkStyle,
  material: THREE.Material,
  baseSize: number,
  sizeAt: (t: number) => number = () => 1,
  range: [number, number] = [0, 1],
): THREE.Group {
  const group = new THREE.Group();
  const length = curve.getLength() * (range[1] - range[0]);
  const torus =
    style === "box"
      ? new RoundedBoxGeometry(1, 1, 1, 2, 0.18)
      : new THREE.TorusGeometry(1, style === "link" ? 0.24 : style === "curb" ? 0.3 : 0.22, 20, 48);
  let t = range[0];
  let index = 0;
  const matrices: THREE.Matrix4[] = [];
  while (t < range[1]) {
    const size = baseSize * sizeAt(t);
    const point = curve.getPointAt(Math.min(t, 1));
    const tangent = curve.getTangentAt(Math.min(t, 1)).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const side = new THREE.Vector3().crossVectors(up, tangent).normalize();
    // 고리 평면이 접선을 품고, 번갈아 눕고(평면 ⟂ 위) 선다(케이블 90°). 커브는 모두 누운 채 ±20° 비튼다.
    const phi =
      style === "cable" || style === "link"
        ? index % 2 === 0
          ? 0
          : Math.PI / 2
        : style === "curb"
          ? index % 2 === 0
            ? 0.35
            : -0.35
          : 0;
    const inPlane = side
      .clone()
      .multiplyScalar(Math.cos(phi))
      .add(up.clone().multiplyScalar(Math.sin(phi)));
    const hole = new THREE.Vector3().crossVectors(tangent, inPlane).normalize();
    const orientation = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(tangent, inPlane, hole),
    );
    const stretch = style === "link" ? 1.7 : style === "curb" ? 1.35 : style === "box" ? 1 : 1.3;
    const flatten = style === "curb" ? 0.6 : 1;
    const scaleVector =
      style === "box"
        ? new THREE.Vector3(size * 1.1, size * 1.1, size * 1.1)
        : new THREE.Vector3(size * stretch, size, size * flatten);
    // 바닥에서 띄우는 높이: 선 고리는 반지름만큼, 누운 고리는 관 두께만큼
    const lift =
      style === "box" ? size * 0.55 : Math.abs(Math.sin(phi)) * size * 1.25 + size * 0.3 * flatten;
    matrices.push(
      new THREE.Matrix4().compose(
        point.clone().add(new THREE.Vector3(0, lift, 0)),
        orientation,
        scaleVector,
      ),
    );
    const step =
      (style === "box" ? 1.12 : style === "link" ? 2.35 : style === "curb" ? 1.75 : 1.85) * size;
    t += step / Math.max(length / (range[1] - range[0]), 0.0001);
    index += 1;
  }
  const instanced = new THREE.InstancedMesh(torus, material, matrices.length);
  matrices.forEach((matrix, i) => {
    instanced.setMatrixAt(i, matrix);
  });
  instanced.castShadow = true;
  instanced.receiveShadow = true;
  group.add(instanced);
  return group;
}

/**
 * 랍스터 잠금 고리
 */
function lobsterClasp(
  material: THREE.Material,
  at: THREE.Vector3,
  direction: THREE.Vector3,
  size: number,
): THREE.Group {
  const group = new THREE.Group();
  const body = mesh(new THREE.CapsuleGeometry(size * 0.55, size * 1.6, 8, 24), material);
  body.scale.set(1, 1, 0.55);
  body.rotation.z = Math.PI / 2;
  group.add(body);
  const ring = mesh(new THREE.TorusGeometry(size * 0.6, size * 0.14, 12, 32), material);
  ring.position.x = size * 1.7;
  ring.rotation.x = Math.PI / 2;
  group.add(ring);
  group.position.copy(at).add(new THREE.Vector3(0, size * 0.5, 0));
  group.rotation.y = Math.atan2(-direction.z, direction.x);
  return group;
}

/**
 * 반지름이 정해진 원 곡선
 */
function circleCurve(radius: number): THREE.Curve<THREE.Vector3> {
  const points = Array.from({ length: 64 }, (_, index) => {
    const angle = (index / 64) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius * 0.82);
  });
  return new THREE.CatmullRomCurve3(points, true);
}

// ───────────────────────── 팔찌 ─────────────────────────

/**
 * 팔찌 모형: 체인·커프·비드·뱅글
 */
function buildBracelet(spec: Spec<"bracelets">, seed: number): Model {
  const group = new THREE.Group();
  const material = metal(spec.metal);
  const random = seeded(seed);
  const curve = circleCurve(2.9);
  if (spec.style === "cuff" || spec.style === "bangle") {
    if (spec.style === "bangle") {
      const bangle = mesh(new THREE.TorusGeometry(3, 0.2, 48, 160), material);
      bangle.rotation.x = Math.PI / 2;
      bangle.position.y = 0.2;
      bangle.scale.set(1, 0.82, 1);
      group.add(bangle);
    } else {
      // 끝이 열린 C자 커프: 고리 모양 띠를 위로 세워 놓는다.
      const shape = new THREE.Shape();
      const outer = 3;
      const inner = 2.86;
      const gap = 0.55;
      shape.absarc(0, 0, outer, gap / 2, Math.PI * 2 - gap / 2, false);
      shape.absarc(0, 0, inner, Math.PI * 2 - gap / 2, gap / 2, true);
      shape.closePath();
      const cuff = mesh(extrude(shape, 1.1, 0.05, 6), material);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = 1.15;
      cuff.scale.set(1, 0.85, 1);
      group.add(cuff);
    }
    return { group, pose: "flatlay" };
  }
  if (spec.style === "bead") {
    const count = 30;
    const beadMaterial = stone(spec.stone ?? "#111111");
    const metalIndex = Math.floor(random() * count);
    for (let index = 0; index < count; index += 1) {
      const point = curve.getPointAt(index / count);
      const bead = mesh(
        new THREE.SphereGeometry(0.3, 48, 32),
        index === metalIndex ? material : beadMaterial,
      );
      bead.position.copy(point).add(new THREE.Vector3(0, 0.3, 0));
      group.add(bead);
    }
    return { group, pose: "flatlay" };
  }
  const style: LinkStyle = spec.style === "curb" ? "curb" : spec.style === "box" ? "box" : "cable";
  const size = style === "curb" ? 0.2 : style === "box" ? 0.17 : 0.12;
  group.add(chainAlong(curve, style, material, size, () => 1, [0.03, 0.97]));
  group.add(lobsterClasp(material, curve.getPointAt(0), curve.getTangentAt(0), 0.2));
  return { group, pose: "flatlay" };
}

// ───────────────────────── 반지 ─────────────────────────

/**
 * 반지의 띠(단면을 한 바퀴 돌려 만든 회전체). dome이 클수록 바깥이 둥글게 솟는다.
 */
function bandGeometry(inner: number, outer: number, width: number, dome = 0): THREE.LatheGeometry {
  const points: THREE.Vector2[] = [];
  const steps = 24;
  for (let index = 0; index <= steps; index += 1) {
    const t = index / steps;
    const angle = Math.PI * t;
    // 바깥은 둥근 돔, 안쪽은 컴포트 핏(살짝 볼록)
    const y = -Math.cos(angle) * (width / 2);
    const r = outer + Math.sin(angle) * dome;
    points.push(new THREE.Vector2(r, y));
  }
  for (let index = steps; index >= 0; index -= 1) {
    const t = index / steps;
    const y = -Math.cos(Math.PI * t) * (width / 2) * 0.96;
    const r = inner - Math.sin(Math.PI * t) * 0.03;
    points.push(new THREE.Vector2(r, y));
  }
  return new THREE.LatheGeometry(points, 160);
}

/**
 * 반지 모형: 밴드·시그넷·스톤·트위스트·스택
 */
function buildRing(spec: Spec<"rings">, seed: number): Model {
  const group = new THREE.Group();
  const ring = new THREE.Group();
  group.add(ring);
  const material = metal(spec.metal);
  const inner = 0.9;
  switch (spec.style) {
    case "band":
      ring.add(mesh(bandGeometry(inner, 1.02, 0.4, 0.05), material));
      break;
    case "chunky":
      ring.add(mesh(bandGeometry(inner, 1.12, 0.85, 0.28), material));
      break;
    case "signet":
    case "stone": {
      ring.add(mesh(bandGeometry(inner, 1.04, 0.42, 0.06), material));
      // 반지 꼭대기(바깥 +X)에 넓은 얼굴을 붙인다. 두께는 X, 폭은 Y(띠 축), 길이는 Z(둘레 방향).
      const head = mesh(new RoundedBoxGeometry(0.4, 0.86, 1.02, 5, 0.16), material);
      head.position.set(1.1, 0, 0);
      ring.add(head);
      if (spec.style === "stone") {
        const cut = new THREE.Shape();
        roundedPolygon(
          [
            [-0.3, 0.24, 0.05],
            [-0.3, -0.24, 0.05],
            [0.3, -0.24, 0.05],
            [0.3, 0.24, 0.05],
          ],
          cut,
        );
        const gem = mesh(
          new THREE.ExtrudeGeometry(cut, {
            depth: 0.08,
            bevelEnabled: true,
            bevelThickness: 0.08,
            bevelSize: 0.06,
            bevelSegments: 1,
          }),
          stone(spec.stone ?? "#111111"),
        );
        gem.position.set(1.3, 0, 0);
        gem.rotation.y = Math.PI / 2;
        ring.add(gem);
      }
      break;
    }
    case "twist": {
      for (const phase of [0, Math.PI]) {
        const points = Array.from({ length: 400 }, (_, index) => {
          const t = (index / 400) * Math.PI * 2;
          const r = 0.98 + Math.cos(t * 14 + phase) * 0.06;
          return new THREE.Vector3(
            Math.cos(t) * r,
            Math.sin(t * 14 + phase) * 0.06,
            Math.sin(t) * r,
          );
        });
        const tube = mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 600, 0.055, 16, true),
          material,
        );
        ring.add(tube);
      }
      break;
    }
    case "stack": {
      const metals = ["silver", "gold", "rose"] as const;
      metals.forEach((kind, index) => {
        const band = mesh(bandGeometry(inner, 1.0, 0.22, 0.04), metal(kind));
        band.position.y = (index - 1) * 0.25;
        ring.add(band);
      });
      break;
    }
  }
  // 띠 축(Y)을 옆으로 눕혀 반지가 바닥에 서 있게 하고, 얼굴이 카메라 쪽으로 오게 돌린다.
  ring.rotation.z = Math.PI / 2;
  ring.rotation.y = -0.5 + seeded(seed)() * 0.1;
  ring.rotation.x = 0.15;
  return { group, pose: "standing" };
}

// ───────────────────────── 목걸이 ─────────────────────────

/**
 * 목걸이가 늘어진 곡선(양 끝이 위, 가운데가 아래)
 */
function necklaceCurve(): THREE.CatmullRomCurve3 {
  const points: Array<[number, number]> = [
    [0, -4.3],
    [1.9, -3.7],
    [3.0, -1.6],
    [3.05, 0.8],
    [2.25, 2.8],
    [0, 3.7],
    [-2.25, 2.8],
    [-3.05, 0.8],
    [-3.0, -1.6],
    [-1.9, -3.7],
  ];
  return new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    true,
    "centripetal",
  );
}

/**
 * 목걸이 모형: 체인·바·진주·스네이크
 */
function buildNecklace(spec: Spec<"necklaces">, seed: number): Model {
  const group = new THREE.Group();
  const material = metal(spec.metal);
  const curve = necklaceCurve();
  // 곡선에서 가장 아래(z 최대) 지점의 t
  const bottomT = 0.5;
  switch (spec.style) {
    case "link": {
      const sizeAt = (t: number) => {
        const distance = Math.min(Math.abs(t - bottomT), 1 - Math.abs(t - bottomT));
        return 0.55 + (1 - distance * 2) ** 2 * 1.1;
      };
      group.add(chainAlong(curve, "link", material, 0.16, sizeAt, [0.02, 0.98]));
      group.add(lobsterClasp(material, curve.getPointAt(0), curve.getTangentAt(0), 0.16));
      break;
    }
    case "curb":
      group.add(chainAlong(curve, "curb", material, 0.16, () => 1, [0.015, 0.985]));
      group.add(lobsterClasp(material, curve.getPointAt(0), curve.getTangentAt(0), 0.16));
      break;
    case "cable":
      group.add(chainAlong(curve, "cable", material, 0.1, () => 1, [0.01, 0.99]));
      break;
    case "snake": {
      const bump = ridgeBump();
      bump.repeat.set(220, 1);
      const snakeMaterial = metal(spec.metal, 0.12);
      snakeMaterial.bumpMap = bump;
      snakeMaterial.bumpScale = 1.5;
      const tube = mesh(new THREE.TubeGeometry(curve, 800, 0.075, 20, true), snakeMaterial);
      tube.position.y = 0.075;
      group.add(tube);
      break;
    }
    case "pearl": {
      const length = curve.getLength();
      const count = Math.floor(length / 0.36);
      const pearl = stone(spec.stone ?? "#f1ece2");
      const random = seeded(seed);
      for (let index = 0; index < count; index += 1) {
        const point = curve.getPointAt(index / count);
        const radius = 0.17 * (0.94 + random() * 0.1);
        const bead = mesh(new THREE.SphereGeometry(radius, 48, 32), pearl);
        bead.position.copy(point).add(new THREE.Vector3(0, radius, 0));
        group.add(bead);
      }
      break;
    }
    case "bar": {
      const thin = mesh(
        new THREE.TubeGeometry(curve, 800, 0.045, 12, true),
        metal(spec.metal, 0.18),
      );
      thin.position.y = 0.03;
      group.add(thin);
      const bottom = curve.getPointAt(bottomT);
      const bar = mesh(new RoundedBoxGeometry(2.0, 0.22, 0.28, 4, 0.08), material);
      bar.position.copy(bottom).add(new THREE.Vector3(0, 0.1, 0.05));
      group.add(bar);
      if (spec.stone) {
        const gem = mesh(new THREE.OctahedronGeometry(0.15, 0), stone(spec.stone));
        gem.scale.set(1, 0.6, 1);
        gem.position.copy(bottom).add(new THREE.Vector3(0, 0.22, 0.05));
        group.add(gem);
      }
      break;
    }
  }
  return { group, pose: "flatlay" };
}

/**
 * 렌더 값의 종류(kind)에 맞는 모형을 만든다. switch가 모든 종류를 다뤄야 타입 검사를 통과한다.
 */
export function buildModel(spec: RenderSpec, seed: number): Model {
  switch (spec.kind) {
    case "sunglasses":
      return buildSunglasses(spec, seed);
    case "suits":
      return buildSuit(spec, seed);
    case "ties":
      return buildTie(spec, seed);
    case "bracelets":
      return buildBracelet(spec, seed);
    case "rings":
      return buildRing(spec, seed);
    case "necklaces":
      return buildNecklace(spec, seed);
  }
}
