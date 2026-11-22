import * as THREE from "three";

/** 둘레에 흩뿌린 별(Points) */
export function createStarfield(count: number, radius: number, seed = 1): THREE.Points {
  let state = seed;
  const random = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
  const positions = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) {
    const theta = random() * Math.PI * 2;
    const phi = Math.acos(2 * random() - 1);
    const r = radius * (0.6 + random() * 0.4);
    positions[index * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[index * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[index * 3 + 2] = r * Math.cos(phi);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: "#d9d4ff",
    size: 1.2,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.7,
  });
  return new THREE.Points(geometry, material);
}
