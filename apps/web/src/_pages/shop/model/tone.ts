/**
 * 상품의 대표 색. 상품 그림을 만드는 값(`render`)에서 정하며, 사진 벽의 "색" 정렬과 배경지 색이 함께 쓴다.
 */
import type { Product } from "@01/catalog";

// 다이얼을 한 바퀴 도는 차례(어두운 쪽 → 금속 → 따뜻한 색 → 차가운 색)
export const TONES = [
  "black",
  "gray",
  "silver",
  "ivory",
  "gold",
  "rose",
  "brown",
  "red",
  "green",
  "blue",
] as const;
export type Tone = (typeof TONES)[number];

function toneOfHex(hex: string): Tone {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
  const high = Math.max(r, g, b);
  const low = Math.min(r, g, b);
  // 아주 어두우면 색이 조금 섞여도 검정으로 보인다.
  if (high < 46) return "black";
  if (high - low < 26) return high < 150 ? "gray" : high < 205 ? "silver" : "ivory";
  const chroma = high - low;
  const hue =
    high === r
      ? ((((g - b) / chroma) % 6) + 6) % 6
      : high === g
        ? (b - r) / chroma + 2
        : (r - g) / chroma + 4;
  if (hue < 0.25 || hue > 5.3) return "red";
  if (hue < 1.1) return high > 200 ? "ivory" : "brown";
  if (hue < 2.9) return "green";
  return "blue";
}

export function toneOf({ render }: Product): Tone {
  switch (render.kind) {
    case "sunglasses":
      return toneOfHex(render.frame);
    case "suits":
      return toneOfHex(render.cloth);
    case "ties":
      return toneOfHex(render.base);
    default:
      // 보석이 있으면 보석 색, 없으면 금속 색
      return render.stone ? toneOfHex(render.stone) : render.metal;
  }
}
