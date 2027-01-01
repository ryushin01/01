// 등에 멘 생명 유지 장치. 아폴로 달 우주복의 배낭(PLSS와 그 위의 산소통 OPS)을 참고해 만들었다:
// 주름진 흰 덮개 천, 덮개 이음과 여미는 끈, 가슴으로 이어지는 호스 네 줄, 조절 손잡이, 충전 마개, 가는 안테나.

import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { bumpMap, color, float, positionLocal, texture, vec2 } from "three/tsl";
import * as THREE from "three/webgpu";

/**
 * @param fine, broad 잡음 그림(천의 결과 주름)
 * @param at 등 한가운데의 자리 { x, back(등의 깊이), chest(가슴의 깊이) }
 */
export function createPack(fine, broad, at) {
  const group = new THREE.Group();
  const cloth = new THREE.MeshPhysicalNodeMaterial({ roughness: 0.86 });
  const p = positionLocal;
  const fold = texture(broad, vec2(p.x.add(p.z), p.y).mul(vec2(1.7, 0.8))).r;
  cloth.colorNode = color("#eceded").mul(texture(fine, p.xy.mul(4)).r.mul(0.1).add(0.86));
  cloth.normalNode = bumpMap(
    fold
      .mul(0.075)
      .add(texture(broad, vec2(p.y, p.x.add(p.z)).mul(vec2(3.4, 1.9))).r.mul(0.022))
      .add(texture(fine, p.xy.mul(3)).r.mul(0.004)),
    float(1),
  );
  cloth.sheen = 0.2;
  cloth.sheenRoughness = 0.5;
  const plain = (hex, roughness, metalness = 0) =>
    new THREE.MeshStandardNodeMaterial({ color: hex, roughness, metalness });
  const hard = plain("#e6e8ea", 0.42);
  const seam = plain("#b9bcc0", 0.9);
  const webbing = plain("#d3d5d6", 0.95);
  const metal = plain("#a7abb0", 0.32, 0.55);
  const dark = plain("#3a3d42", 0.6);
  const hose = plain("#dfe1e2", 0.55);
  const blue = plain("#2c4f8f", 0.5);
  const red = plain("#a8322a", 0.5);

  const add = (geometry, material, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const box = (w, h, d, r, material, ...place) =>
    add(new RoundedBoxGeometry(w, h, d, 5, r), material, ...place);
  const tube = (points, r, material, rings = false) => {
    const curve = new THREE.CatmullRomCurve3(points.map((v) => new THREE.Vector3(...v)));
    const shape = new THREE.TubeGeometry(curve, 64, r, 12);
    if (rings) {
      // 호스의 주름: 길이를 따라 굵기를 물결치게
      const q = shape.attributes.position;
      const c = new THREE.Vector3();
      const v = new THREE.Vector3();
      for (let i = 0; i <= 64; i++) {
        curve.getPointAt(i / 64, c);
        for (let j = 0; j <= 12; j++) {
          const k = i * 13 + j;
          v.fromBufferAttribute(q, k)
            .sub(c)
            .multiplyScalar(i % 2 ? 0.86 : 1.08)
            .add(c);
          q.setXYZ(k, v.x, v.y, v.z);
        }
      }
      shape.computeVertexNormals();
    }
    return add(shape, material, 0, 0, 0);
  };

  // 본체: 아래가 살짝 좁은 상자에 천 덮개
  const W = 0.43;
  const H = 0.57;
  const D = 0.165;
  const body = new RoundedBoxGeometry(W, H, D, 10, 0.05);
  const q = body.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const t = q.getY(i) / H + 0.5;
    const puff = Math.cos((q.getX(i) / W) * Math.PI) * Math.sin(t * Math.PI);
    const z = q.getZ(i);
    q.setXYZ(i, q.getX(i) * (0.93 + 0.07 * t), q.getY(i), z + (z > 0 ? 0.014 * puff : 0));
  }
  body.computeVertexNormals();
  const middle = D / 2;
  add(body, cloth, 0, 0, middle);
  const face = D + 0.012;

  // 덮개의 이음: 가운데 세로로 여민 자리와 위아래 덮개
  const line = (w, h, x, y, z = face) => box(w, h, 0.006, 0.002, seam, x, y, z);
  box(0.052, H * 0.66, 0.008, 0.003, webbing, 0.085, -0.035, face + 0.001);
  line(0.004, H * 0.66, 0.057, -0.035, face + 0.002);
  box(W * 0.9, 0.11, 0.012, 0.005, cloth, 0, 0.21, face - 0.001);
  line(W * 0.88, 0.004, 0, 0.153, face + 0.001);
  box(W * 0.84, 0.085, 0.012, 0.005, cloth, 0, -0.222, face - 0.006);
  line(W * 0.82, 0.004, 0, -0.178, face - 0.002);
  // 여미는 끈과 쇠고리
  for (const [x, y] of [
    [-0.13, 0.15],
    [0.0, 0.15],
    [0.145, 0.15],
    [-0.11, -0.18],
    [0.1, -0.18],
  ]) {
    box(0.024, 0.062, 0.007, 0.003, webbing, x, y, face + 0.005);
    box(0.032, 0.014, 0.01, 0.003, metal, x, y - 0.018, face + 0.008);
  }
  // 왼쪽 아래의 작은 점검창과 눈금
  box(0.095, 0.07, 0.008, 0.006, hard, -0.105, -0.075, face + 0.002);
  box(0.07, 0.007, 0.004, 0.001, dark, -0.105, -0.058, face + 0.007);
  box(0.045, 0.007, 0.004, 0.001, dark, -0.1175, -0.075, face + 0.007);
  box(0.055, 0.007, 0.004, 0.001, dark, -0.1125, -0.092, face + 0.007);

  // 산소통 상자(OPS): 본체 위에 따로 얹혀 끈으로 묶임
  const top = H / 2 + 0.077;
  box(0.37, 0.145, 0.15, 0.038, cloth, 0, top, middle - 0.008);
  for (const x of [-0.115, 0.115]) {
    box(0.03, 0.155, 0.158, 0.012, webbing, x, top, middle - 0.008);
    box(0.04, 0.02, 0.012, 0.004, metal, x, top - 0.03, D + 0.0);
  }
  line(0.34, 0.004, 0, top + 0.03, D - 0.005);
  // 손잡이와 안테나
  tube(
    [
      [-0.06, top + 0.066, 0.07],
      [-0.05, top + 0.098, 0.07],
      [0.05, top + 0.098, 0.07],
      [0.06, top + 0.066, 0.07],
    ],
    0.008,
    metal,
  );
  add(
    new THREE.CylinderGeometry(0.0022, 0.0035, 0.3, 8),
    metal,
    0.15,
    top + 0.2,
    0.05,
    0.06,
    0,
    -0.05,
  );
  add(new THREE.CylinderGeometry(0.011, 0.013, 0.03, 12), dark, 0.157, top + 0.07, 0.045);

  // 옆면: 조절 손잡이와 마개
  for (const side of [-1, 1]) {
    const x = side * (W / 2 - 0.004);
    add(
      new THREE.CylinderGeometry(0.026, 0.028, 0.022, 20),
      metal,
      x,
      -0.14,
      middle,
      0,
      0,
      Math.PI / 2,
    );
    add(
      new THREE.CylinderGeometry(0.019, 0.019, 0.03, 20),
      side < 0 ? blue : red,
      x,
      -0.14,
      middle,
      0,
      0,
      Math.PI / 2,
    );
    add(
      new THREE.CylinderGeometry(0.017, 0.019, 0.02, 16),
      hard,
      x,
      -0.07,
      middle + 0.015,
      0,
      0,
      Math.PI / 2,
    );
    // 어깨 끈
    tube(
      [
        [side * 0.13, 0.23, 0.0],
        [side * 0.15, 0.325, -0.1],
        [side * 0.14, 0.27, -0.29],
        [side * 0.13, 0.13, at.chest - at.back - 0.012],
      ],
      0.013,
      webbing,
    );
    // 가슴으로 이어지는 호스 두 줄씩
    for (const [low, out] of [
      [-0.2, 0.03],
      [-0.235, 0.062],
    ])
      tube(
        [
          [side * (W / 2 - 0.05), low, middle - 0.02],
          [side * (W / 2 + out), low - 0.03, middle - 0.08],
          [side * (W / 2 + out * 0.9), low + 0.02, -0.16],
          [side * (W / 2 - 0.03), low + 0.12, at.chest - at.back + 0.02],
          [side * 0.09, low + 0.2, at.chest - at.back - 0.02],
        ],
        0.0125,
        hose,
        true,
      );
  }
  // 바닥: 충전 마개 셋
  for (const [x, m] of [
    [-0.09, blue],
    [0, metal],
    [0.09, red],
  ])
    add(new THREE.CylinderGeometry(0.02, 0.017, 0.028, 18), m, x, -H / 2 - 0.008, middle);

  group.position.set(at.x, 1.33, at.back - 0.012);
  return group;
}
