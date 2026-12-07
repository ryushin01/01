/**
 * 렌더 스튜디오의 재질·텍스처. 원단 결·대모 무늬·금속은 모두 캔버스와 수식으로 직접 만든다(외부 이미지 없음).
 */
import type { Metal } from "@01/catalog";
import * as THREE from "three";

/**
 * 씨앗이 같으면 늘 같은 값을 내는 난수(상품 그림을 다시 만들어도 무늬가 같게).
 */
export function seeded(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

/**
 * 그림을 그릴 정사각 캔버스와 2D 그리기 도구
 */
function canvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const element = document.createElement("canvas");
  element.width = size;
  element.height = size;
  const context = element.getContext("2d");
  if (!context) throw new Error("2D 캔버스를 만들 수 없습니다.");
  return [element, context];
}

/**
 * 캔버스를 three.js 텍스처로 바꾼다(반복·색 공간 설정 포함).
 */
function toTexture(
  element: HTMLCanvasElement,
  repeat: number,
  color: boolean,
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(element);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.anisotropy = 8;
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** 아주 고운 능직(트윌) 결. 회색조라 bumpMap·roughnessMap으로 쓴다. */
export function twillBump(seed: number, density = 4, size = 512): THREE.CanvasTexture {
  const [element, context] = canvas(size);
  const random = seeded(seed);
  context.fillStyle = "#808080";
  context.fillRect(0, 0, size, size);
  context.lineWidth = 1;
  for (let offset = -size; offset < size * 2; offset += density) {
    const shade = 100 + Math.floor(random() * 80);
    context.strokeStyle = `rgb(${shade},${shade},${shade})`;
    context.beginPath();
    context.moveTo(offset, 0);
    context.lineTo(offset + size, size);
    context.stroke();
  }
  // 실의 굵기 차이
  for (let index = 0; index < size * 6; index += 1) {
    const shade = Math.floor(random() * 255);
    context.fillStyle = `rgba(${shade},${shade},${shade},0.18)`;
    context.fillRect(random() * size, random() * size, 1 + random() * 2, 1);
  }
  return toTexture(element, 1, false);
}

/** 슈트 원단 색 텍스처(무지·핀스트라이프·글렌체크·헤링본) */
export function woolMap(
  base: string,
  pattern: "solid" | "pinstripe" | "check" | "herringbone",
  accent: string,
  seed: number,
): THREE.CanvasTexture {
  const size = 1024;
  const [element, context] = canvas(size);
  const random = seeded(seed);
  context.fillStyle = base;
  context.fillRect(0, 0, size, size);
  // 울 특유의 얼룩진 색 차이
  for (let index = 0; index < 9000; index += 1) {
    const light = random() > 0.5;
    context.fillStyle = light ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.035)";
    context.fillRect(random() * size, random() * size, 2 + random() * 6, 1 + random() * 2);
  }
  context.globalAlpha = 1;
  if (pattern === "pinstripe") {
    context.strokeStyle = accent;
    context.globalAlpha = 0.55;
    context.lineWidth = 1.6;
    for (let x = 0; x < size; x += 64) {
      context.beginPath();
      for (let y = 0; y < size; y += 4) {
        context.moveTo(x + (random() - 0.5) * 0.8, y);
        context.lineTo(x + (random() - 0.5) * 0.8, y + 3);
      }
      context.stroke();
    }
  } else if (pattern === "check") {
    context.fillStyle = accent;
    // 글렌체크: 굵은 띠와 가는 줄이 가로세로로 겹친다.
    for (let start = 0; start < size; start += 256) {
      context.globalAlpha = 0.35;
      context.fillRect(start, 0, 96, size);
      context.fillRect(0, start, size, 96);
      context.globalAlpha = 0.25;
      for (let line = 0; line < 96; line += 12) {
        context.fillRect(start + 128 + line, 0, 4, size);
        context.fillRect(0, start + 128 + line, size, 4);
      }
    }
    context.globalAlpha = 0.5;
    context.strokeStyle = "#7a5a52";
    context.lineWidth = 2;
    for (let start = 64; start < size; start += 256) {
      context.beginPath();
      context.moveTo(start, 0);
      context.lineTo(start, size);
      context.moveTo(0, start);
      context.lineTo(size, start);
      context.stroke();
    }
  } else if (pattern === "herringbone") {
    context.strokeStyle = accent;
    context.lineWidth = 3;
    const column = 32;
    for (let x = 0; x < size; x += column) {
      const direction = (x / column) % 2 === 0 ? 1 : -1;
      for (let y = -column; y < size + column; y += 6) {
        context.globalAlpha = 0.35 + random() * 0.25;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x + column, y + direction * column * 0.6);
        context.stroke();
      }
    }
  }
  context.globalAlpha = 1;
  return toTexture(element, 1, true);
}

/** 넥타이 실크 무늬 */
export function silkMap(
  base: string,
  pattern: "solid" | "stripe" | "dot" | "grenadine" | "medallion",
  accent: string,
  seed: number,
): THREE.CanvasTexture {
  const size = 1024;
  const [element, context] = canvas(size);
  const random = seeded(seed);
  context.fillStyle = base;
  context.fillRect(0, 0, size, size);
  if (pattern === "stripe") {
    context.save();
    context.translate(size / 2, size / 2);
    context.rotate(-Math.PI / 4);
    for (let offset = -size * 1.5; offset < size * 1.5; offset += 220) {
      context.fillStyle = accent;
      context.fillRect(offset, -size * 1.5, 70, size * 3);
      context.fillStyle = "#f2efe8";
      context.fillRect(offset + 100, -size * 1.5, 14, size * 3);
    }
    context.restore();
  } else if (pattern === "dot") {
    context.fillStyle = accent;
    for (let y = 0; y < size; y += 48) {
      for (let x = (y / 48) % 2 === 0 ? 0 : 24; x < size; x += 48) {
        context.beginPath();
        context.arc(x, y, 5, 0, Math.PI * 2);
        context.fill();
      }
    }
  } else if (pattern === "medallion") {
    for (let y = 40; y < size; y += 128) {
      for (let x = (y / 128) % 2 < 1 ? 40 : 104; x < size + 64; x += 128) {
        context.fillStyle = accent;
        for (let petal = 0; petal < 4; petal += 1) {
          const angle = (petal * Math.PI) / 2;
          context.beginPath();
          context.ellipse(
            x + Math.cos(angle) * 12,
            y + Math.sin(angle) * 12,
            11,
            6,
            angle,
            0,
            Math.PI * 2,
          );
          context.fill();
        }
        context.fillStyle = base;
        context.beginPath();
        context.arc(x, y, 5, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = accent;
        context.beginPath();
        context.arc(x, y, 2.5, 0, Math.PI * 2);
        context.fill();
      }
    }
  } else if (pattern === "grenadine") {
    // 성글게 짠 그레나딘: 촘촘한 격자와 작은 구멍
    context.fillStyle = accent;
    for (let y = 0; y < size; y += 8) {
      for (let x = (y / 8) % 2 === 0 ? 0 : 4; x < size; x += 8) {
        context.globalAlpha = 0.5 + random() * 0.5;
        context.fillRect(x, y, 5, 5);
      }
    }
    context.globalAlpha = 1;
    context.fillStyle = "rgba(0,0,0,0.45)";
    for (let y = 2; y < size; y += 8) {
      for (let x = (y / 8) % 2 === 0 ? 6 : 2; x < size; x += 8) context.fillRect(x, y, 2, 2);
    }
  }
  // 실크 결
  for (let index = 0; index < 14000; index += 1) {
    context.fillStyle = random() > 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.04)";
    context.fillRect(random() * size, random() * size, 6 + random() * 10, 1);
  }
  return toTexture(element, 1, true);
}

/**
 * 그레나딘(올이 굵게 짜인 넥타이 원단)의 요철
 */
export function grenadineBump(seed: number): THREE.CanvasTexture {
  const size = 512;
  const [element, context] = canvas(size);
  const random = seeded(seed);
  context.fillStyle = "#606060";
  context.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 8) {
    for (let x = (y / 8) % 2 === 0 ? 0 : 4; x < size; x += 8) {
      const shade = 170 + Math.floor(random() * 60);
      context.fillStyle = `rgb(${shade},${shade},${shade})`;
      context.fillRect(x, y, 5, 5);
    }
  }
  return toTexture(element, 1, false);
}

/** 대모(거북 등껍질) 무늬 아세테이트 */
export function tortoiseMap(base: string, seed: number): THREE.CanvasTexture {
  const size = 1024;
  const [element, context] = canvas(size);
  const random = seeded(seed);
  context.fillStyle = base;
  context.fillRect(0, 0, size, size);
  for (let index = 0; index < 260; index += 1) {
    const x = random() * size;
    const y = random() * size;
    const radius = 12 + random() * 70;
    const amber = random() > 0.55;
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    if (amber) {
      gradient.addColorStop(0, "rgba(214,140,58,0.75)");
      gradient.addColorStop(1, "rgba(160,90,30,0)");
    } else {
      gradient.addColorStop(0, "rgba(20,10,4,0.85)");
      gradient.addColorStop(1, "rgba(20,10,4,0)");
    }
    context.fillStyle = gradient;
    context.beginPath();
    context.ellipse(x, y, radius * 1.6, radius, random() * Math.PI, 0, Math.PI * 2);
    context.fill();
  }
  const texture = toTexture(element, 1, true);
  texture.repeat.set(1.6, 1.6);
  return texture;
}

/** 스네이크 체인의 가로 마디 */
export function ridgeBump(): THREE.CanvasTexture {
  const [element, context] = canvas(256);
  for (let x = 0; x < 256; x += 8) {
    const gradient = context.createLinearGradient(x, 0, x + 8, 0);
    gradient.addColorStop(0, "#202020");
    gradient.addColorStop(0.5, "#f0f0f0");
    gradient.addColorStop(1, "#202020");
    context.fillStyle = gradient;
    context.fillRect(x, 0, 8, 256);
  }
  return toTexture(element, 1, false);
}

// 금속 색(은·금·로즈골드·검정)
const METAL_COLORS: Record<Metal, string> = {
  silver: "#dcdde0",
  gold: "#e6bd63",
  rose: "#e3a790",
  black: "#2a2a2e",
};

/**
 * 금속 재질. roughness가 낮을수록 거울처럼 반사한다.
 */
export function metal(kind: Metal, roughness = 0.16): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: METAL_COLORS[kind],
    metalness: 1,
    roughness: kind === "black" ? 0.24 : roughness,
    clearcoat: kind === "black" ? 0.6 : 0,
    envMapIntensity: 1.25,
  });
}

/** 보석·준보석. 짙은 돌(오닉스·라피스)은 불투명, 나머지는 빛이 통과한다. */
export function stone(color: string): THREE.MeshPhysicalMaterial {
  const tone = new THREE.Color(color);
  const hsl = { h: 0, s: 0, l: 0 };
  tone.getHSL(hsl);
  if (hsl.l < 0.12) {
    return new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.4,
    });
  }
  if (hsl.l > 0.85) {
    // 진주: 은은한 무지개빛
    return new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.22,
      sheen: 0.6,
      sheenColor: new THREE.Color("#ffe9f0"),
      iridescence: 0.7,
      iridescenceIOR: 1.4,
      clearcoat: 0.8,
      envMapIntensity: 1.1,
    });
  }
  if (hsl.s > 0.5 && hsl.l < 0.4 && color.toLowerCase() === "#1f3b8c") {
    // 라피스: 불투명한 파랑에 금빛 점
    return new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.18,
      clearcoat: 0.8,
      envMapIntensity: 1,
    });
  }
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0,
    transmission: 0.85,
    thickness: 0.6,
    ior: 1.7,
    specularIntensity: 1,
    attenuationColor: tone,
    attenuationDistance: 0.4,
    envMapIntensity: 1.6,
  });
}
