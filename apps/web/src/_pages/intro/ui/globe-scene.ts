import * as THREE from "three";

/** 서울 좌표 */
export const SEOUL = { lat: 37.5665, lon: 126.978 };

const DEG = Math.PI / 180;

/** 위도·경도 → 구 위의 점(경도 0이 카메라 쪽 +Z) */
export function latLonToVector(lat: number, lon: number, radius = 1): THREE.Vector3 {
  const phi = lat * DEG;
  const lambda = lon * DEG;
  return new THREE.Vector3(
    Math.cos(phi) * Math.sin(lambda) * radius,
    Math.sin(phi) * radius,
    Math.cos(phi) * Math.cos(lambda) * radius,
  );
}

/** 이 회전값이면 (lat, lon)이 화면 정면에 온다. */
export function facingRotation(lat: number, lon: number): { x: number; y: number } {
  return { x: lat * DEG, y: -lon * DEG };
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

/** 지금 각도에서 앞으로 돌며 목표 각도(2π 주기)에 닿는 가장 가까운 값 */
export function nextAngle(current: number, target: number): number {
  const turn = Math.PI * 2;
  let candidate = target + Math.ceil((current - target) / turn) * turn;
  if (candidate - current < Math.PI * 0.6) candidate += turn;
  return candidate;
}

/** 육지 마스크(등장방형, 흰색=육지)에서 피보나치 구 점 가운데 육지만 고른다. */
export function landPoints(mask: ImageData, count: number): Float32Array {
  const positions: number[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let index = 0; index < count; index += 1) {
    const y = 1 - (index / (count - 1)) * 2;
    const radius = Math.sqrt(1 - y * y);
    const theta = golden * index;
    const x = Math.cos(theta) * radius;
    const z = Math.sin(theta) * radius;
    const lat = Math.asin(y) / DEG;
    const lon = Math.atan2(x, z) / DEG;
    const u = Math.floor(((lon + 180) / 360) * mask.width) % mask.width;
    const v = Math.min(mask.height - 1, Math.floor(((90 - lat) / 180) * mask.height));
    const value = mask.data[(v * mask.width + u) * 4] ?? 0;
    if (value > 128) positions.push(x, y, z);
  }
  return new Float32Array(positions);
}

const dotVertex = /* glsl */ `
  uniform float uSize;
  uniform vec3 uSeoul;
  uniform float uHighlight;
  varying float vFacing;
  varying float vNear;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec3 normal = normalize(mat3(modelMatrix) * position);
    vec3 toCamera = normalize(cameraPosition - world.xyz);
    vFacing = dot(normal, toCamera);
    vNear = (1.0 - smoothstep(0.03, 0.16, distance(position, uSeoul))) * uHighlight;
    vec4 mv = viewMatrix * world;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (1.0 + vNear * 0.8) * (3.0 / -mv.z);
  }
`;

const dotFragment = /* glsl */ `
  uniform vec3 uAccent;
  varying float vFacing;
  varying float vNear;
  void main() {
    if (vFacing < -0.05) discard;
    // 네모난 점(레퍼런스의 사각 픽셀 질감)
    float alpha = smoothstep(-0.05, 0.45, vFacing);
    vec3 color = mix(vec3(0.93, 0.91, 0.88), uAccent, vNear);
    gl_FragColor = vec4(color, alpha * (0.55 + vNear * 0.45));
  }
`;

function haloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  if (context) {
    // 스프라이트 반지름의 2/3 지점이 지구 테두리다.
    const gradient = context.createRadialGradient(256, 256, 0, 256, 256, 256);
    gradient.addColorStop(0, "rgba(255,240,228,0)");
    gradient.addColorStop(0.6, "rgba(255,240,228,0)");
    gradient.addColorStop(0.665, "rgba(255,240,228,0.38)");
    gradient.addColorStop(0.74, "rgba(255,236,220,0.1)");
    gradient.addColorStop(1, "rgba(255,236,220,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 512, 512);
  }
  return new THREE.CanvasTexture(canvas);
}

function flareTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (context) {
    const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, "rgba(255,248,240,1)");
    gradient.addColorStop(0.15, "rgba(255,236,220,0.55)");
    gradient.addColorStop(1, "rgba(255,230,210,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 256, 256);
  }
  return new THREE.CanvasTexture(canvas);
}

export interface GlobeScene {
  /** progress: 0(돌기 시작) → 1(착륙 완료) */
  render: (state: { spin: number; tilt: number; highlight: number; pulse: number }) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

export function createGlobeScene(canvas: HTMLCanvasElement, mask: ImageData): GlobeScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 5);

  const tilt = new THREE.Group();
  const spin = new THREE.Group();
  tilt.add(spin);
  scene.add(tilt);

  // 뒤쪽 점을 가리는 검은 구
  spin.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(0.985, 64, 48),
      new THREE.MeshBasicMaterial({ color: "#000000" }),
    ),
  );

  const seoul = latLonToVector(SEOUL.lat, SEOUL.lon);
  const dotGeometry = new THREE.BufferGeometry();
  dotGeometry.setAttribute("position", new THREE.BufferAttribute(landPoints(mask, 42000), 3));
  const dotMaterial = new THREE.ShaderMaterial({
    vertexShader: dotVertex,
    fragmentShader: dotFragment,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uSize: { value: 4.2 * renderer.getPixelRatio() },
      uSeoul: { value: seoul },
      uHighlight: { value: 0 },
      uAccent: { value: new THREE.Color("#ff8a4a") },
    },
  });
  spin.add(new THREE.Points(dotGeometry, dotMaterial));

  // 가장자리 빛: 지구 테두리를 따라 옅게 번지는 고리(뒤에 둔 스프라이트)
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTexture(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  halo.scale.set(3, 3, 1);
  halo.position.z = -0.2;
  scene.add(halo);

  // 왼쪽 위 광원 플레어
  const flare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: flareTexture(),
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  flare.scale.set(0.9, 0.9, 1);
  flare.position.set(-0.62, 0.72, 0.9);
  scene.add(flare);

  // 서울 표식: 고리 두 개 + 빛기둥
  const marker = new THREE.Group();
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: "#ff8a4a",
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.035, 0.045, 48), ringMaterial);
  const ringOuter = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.076, 48), ringMaterial.clone());
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.004, 0.35, 8),
    new THREE.MeshBasicMaterial({ color: "#ffb37f", transparent: true, depthWrite: false }),
  );
  beam.rotation.x = Math.PI / 2;
  beam.position.z = 0.175;
  marker.add(ring, ringOuter, beam);
  marker.position.copy(seoul.clone().multiplyScalar(1.005));
  marker.lookAt(seoul.clone().multiplyScalar(2));
  spin.add(marker);

  const resize = (width: number, height: number) => {
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // 세로 화면에서도 지구가 잘리지 않게 거리를 맞춘다.
    camera.position.z = width < height ? 5 * Math.min(1.8, (height / width) * 0.8) : 5;
    camera.updateProjectionMatrix();
  };

  return {
    render: ({ spin: spinAngle, tilt: tiltAngle, highlight, pulse }) => {
      spin.rotation.y = spinAngle;
      tilt.rotation.x = tiltAngle;
      dotMaterial.uniforms.uHighlight = { value: highlight };
      marker.visible = highlight > 0.01;
      const wave = (pulse % 1.6) / 1.6;
      ring.material.opacity = highlight;
      ringOuter.scale.setScalar(1 + wave * 1.6);
      ringOuter.material.opacity = highlight * (1 - wave);
      beam.material.opacity = highlight * 0.9;
      renderer.render(scene, camera);
    },
    resize,
    dispose: () => {
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
          object.geometry.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
