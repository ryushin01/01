/**
 * 행성 재질(셰이더). 사진(텍스처) 없이 수식으로 대륙·띠·크레이터 느낌을 그린다(절차적 생성).
 *
 * 셰이더는 GPU에서 도는 작은 프로그램(GLSL 언어)이다.
 * - 정점 셰이더(vertex): 꼭짓점마다 "화면 어디에 놓일지" 계산한다.
 * - 프래그먼트 셰이더(fragment): 픽셀마다 "무슨 색일지" 계산한다.
 * - uniform: 자바스크립트가 넘겨 주는 값(색·씨앗·빛 방향)  - varying: 정점 셰이더가 프래그먼트 셰이더로 넘기는 값
 */
import * as THREE from "three";

// 행성 하나의 모습. palette: [깊은 색, 중간 색, 밝은 색], bands: 0이면 암석형·1이면 가스형(가로 띠),
// seed: 무늬 씨앗(값이 다르면 무늬가 다르다), atmosphere: 가장자리에 비치는 대기 색
export interface PlanetLook {
  palette: [string, string, string];
  bands: number;
  seed: number;
  atmosphere: string;
}

// 정점 셰이더: 법선(면이 바라보는 방향)과 위치를 프래그먼트 셰이더로 넘기고, 꼭짓점의 화면 위치를 정한다.
// (/* glsl */ 표시는 편집기가 이 글자를 GLSL로 색칠하게 하는 표시일 뿐이다.)
const vertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vWorldNormal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// 프래그먼트 셰이더: hash3(가짜 난수) → noise(부드러운 잡음) → fbm(잡음을 다섯 겹 쌓아 자연스러운 얼룩)으로 무늬를 만들고,
// 높이에 따라 세 색을 섞은 뒤, 빛 방향으로 밝기를, 가장자리에 대기 색을 더한다. uHighlight는 마우스를 올렸을 때 대기를 더 밝힌다.
const fragmentShader = /* glsl */ `
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uLight;
  uniform float uBands;
  uniform float uSeed;
  uniform vec3 uLightDir;
  uniform vec3 uAtmosphere;
  uniform float uHighlight;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vWorldNormal;

  vec3 hash3(vec3 p) {
    p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
    return -1.0 + 2.0 * fract(sin(p + uSeed) * 43758.5453123);
  }
  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(dot(hash3(i), f), dot(hash3(i + vec3(1,0,0)), f - vec3(1,0,0)), u.x),
                   mix(dot(hash3(i + vec3(0,1,0)), f - vec3(0,1,0)), dot(hash3(i + vec3(1,1,0)), f - vec3(1,1,0)), u.x), u.y),
               mix(mix(dot(hash3(i + vec3(0,0,1)), f - vec3(0,0,1)), dot(hash3(i + vec3(1,0,1)), f - vec3(1,0,1)), u.x),
                   mix(dot(hash3(i + vec3(0,1,1)), f - vec3(0,1,1)), dot(hash3(i + vec3(1,1,1)), f - vec3(1,1,1)), u.x), u.y), u.z);
  }
  float fbm(vec3 p) {
    float value = 0.0;
    float amplitude = 0.5;
    for (int i = 0; i < 5; i++) {
      value += amplitude * noise(p);
      p *= 2.03;
      amplitude *= 0.5;
    }
    return value;
  }
  void main() {
    vec3 p = normalize(vPosition);
    float n = fbm(p * 2.6);
    float band = sin((p.y + n * 0.35) * 18.0) * 0.5 + 0.5;
    float t = mix(n * 1.4 + 0.5, band, uBands);
    vec3 color = mix(uDeep, uMid, smoothstep(0.25, 0.55, t));
    color = mix(color, uLight, smoothstep(0.6, 0.9, t));
    // 크레이터 같은 잔무늬
    float detail = fbm(p * 14.0);
    color *= 0.85 + detail * 0.35;
    float diffuse = max(dot(normalize(vWorldNormal), normalize(uLightDir)), 0.0);
    vec3 lit = color * (0.08 + diffuse * 1.05);
    // 가장자리 대기
    float rim = pow(1.0 - max(dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0), 3.0);
    lit += uAtmosphere * rim * (0.35 + uHighlight * 0.9);
    gl_FragColor = vec4(lit, 1.0);
    #include <colorspace_fragment>
  }
`;

/**
 * 행성 모습으로 셰이더 재질을 만든다. uniforms의 값은 만든 뒤에도 바꿀 수 있다(예: uHighlight).
 */
export function createPlanetMaterial(look: PlanetLook): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uDeep: { value: new THREE.Color(look.palette[0]) },
      uMid: { value: new THREE.Color(look.palette[1]) },
      uLight: { value: new THREE.Color(look.palette[2]) },
      uBands: { value: look.bands },
      uSeed: { value: look.seed },
      uLightDir: { value: new THREE.Vector3(-1, 0.6, 0.8) },
      uAtmosphere: { value: new THREE.Color(look.atmosphere) },
      uHighlight: { value: 0 },
    },
  });
}

// 카테고리별 행성 모습(이벤트 지도)과 쇼핑몰 첫 화면의 행성 01(home).
// `satisfies`로 모양만 검사해 `PLANET_LOOKS.home`처럼 키 이름이 타입에 남는다.
export const PLANET_LOOKS = {
  sunglasses: {
    palette: ["#0b0c10", "#2c3038", "#9aa3b5"],
    bands: 0,
    seed: 1.3,
    atmosphere: "#7f9cff",
  },
  suits: {
    palette: ["#141a2c", "#2e3b5e", "#8d9ac0"],
    bands: 0.8,
    seed: 2.1,
    atmosphere: "#6f86c9",
  },
  ties: {
    palette: ["#3a0d16", "#8c2a35", "#e3a37a"],
    bands: 0.6,
    seed: 3.7,
    atmosphere: "#ff7a6a",
  },
  bracelets: {
    palette: ["#1d2430", "#8e98a6", "#eef1f5"],
    bands: 0,
    seed: 4.4,
    atmosphere: "#cfe3ff",
  },
  rings: {
    palette: ["#2e1e08", "#a8792c", "#f3d58b"],
    bands: 0.3,
    seed: 5.9,
    atmosphere: "#ffcf73",
  },
  necklaces: {
    palette: ["#14201c", "#3f6b5a", "#cfe7d6"],
    bands: 0.15,
    seed: 6.2,
    atmosphere: "#86f0c4",
  },
  home: {
    palette: ["#7a3a22", "#cf6b3c", "#f5b48a"],
    bands: 0.05,
    seed: 7.7,
    atmosphere: "#ff8a4a",
  },
} satisfies Record<string, PlanetLook>;
