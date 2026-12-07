import * as THREE from "three";

/**
 * 둘레에 흩뿌린 별(Points = 점 묶음). 점 하나가 별 하나라 수천 개를 그려도 가볍다.
 * 시드가 같으면 별자리가 늘 같다(시각 회귀 검사와 서버·브라우저 결과를 맞추려고 Math.random을 쓰지 않는다).
 */
export function createStarfield(count: number, radius: number, seed = 1): THREE.Points {
  // 선형 합동 생성기(LCG): 간단한 공식으로 0 이상 1 미만의 값을 차례로 만든다.
  let state = seed;
  const random = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
  // 별 하나에 x·y·z 세 값. Float32Array는 GPU로 그대로 넘길 수 있는 숫자 배열이다.
  const positions = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) {
    // 구 표면에 고르게 뿌리는 공식(각도 둘), 거리는 반지름의 60~100% 사이
    const theta = random() * Math.PI * 2;
    const phi = Math.acos(2 * random() - 1);
    const r = radius * (0.6 + random() * 0.4);
    positions[index * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[index * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[index * 3 + 2] = r * Math.cos(phi);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  // sizeAttenuation: false — 멀어도 별 크기가 줄지 않는다(화면에서 늘 1.2픽셀).
  const material = new THREE.PointsMaterial({
    color: "#d9d4ff",
    size: 1.2,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.7,
  });
  return new THREE.Points(geometry, material);
}
