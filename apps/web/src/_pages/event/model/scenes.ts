/**
 * 이벤트 화면의 장면 차례와 색. 첫 장면(불꽃), 이야기, 카테고리 여섯이 스크롤을 따라 이어진다.
 */
import { CATEGORIES, type Category } from "@/entities/product";

export type SceneId = "spark" | "story" | Category;
export const SCENES: readonly SceneId[] = ["spark", "story", ...CATEGORIES];

// 장면 하나가 차지하는 스크롤 길이(화면 높이의 배수)
export const SCENE_LENGTH = 1.5;
// 장면 안에서 글이 나타나고(IN) 사라지고(OUT) 다음 장면으로 타들어 가는(BURN) 구간
export const IN = [0.02, 0.26] as const;
export const OUT = [0.56, 0.7] as const;
export const BURN = [0.6, 1] as const;

// 물감 색 넷: 종이, 옅은 번짐, 짙은 번짐, 가장 짙은 곳. 불꽃의 색(노을·주홍·숯)을 벗어나지 않는다.
export const PALETTES: Record<SceneId, readonly [string, string, string, string]> = {
  spark: ["#fdf3e4", "#fbc98f", "#f0794a", "#a93226"],
  story: ["#fbe3d0", "#f8d3bb", "#f3bda0", "#e29a7c"],
  sunglasses: ["#ffe9c9", "#ffcf8a", "#f5a04b", "#c65a24"],
  suits: ["#f7ddd2", "#efb7a4", "#cf7c6c", "#7f3540"],
  ties: ["#fdebd2", "#f7cf9d", "#d99a5b", "#7d5a2e"],
  bracelets: ["#f4d9cf", "#eba890", "#d2573c", "#701f1f"],
  rings: ["#ffe6dc", "#ffc2ac", "#f08a72", "#b5413d"],
  necklaces: ["#fff0cf", "#ffd98c", "#f3ac45", "#b8631c"],
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));
export function smooth(from: number, to: number, value: number): number {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}

/** 스크롤 위치(장면 단위)를 지금 장면, 그 안의 진행, 다음 장면으로 타들어 간 정도로 바꾼다. */
export function sceneAt(position: number) {
  const last = SCENES.length - 1;
  const index = Math.min(last, Math.max(0, Math.floor(position)));
  const inside = Math.min(1, Math.max(0, position - index));
  return { index, inside, burn: index === last ? 0 : smooth(BURN[0], BURN[1], inside) };
}

/**
 * 장면 글의 보임 정도. enter는 나타난 만큼, leave는 사라진 만큼(0~1).
 * 첫 장면의 글은 처음부터 있고, 마지막 장면의 글은 사라지지 않는다.
 */
export function wordsAt(scene: number, position: number) {
  const inside = position - scene;
  return {
    enter: scene === 0 ? 1 : smooth(IN[0], IN[1], inside),
    leave: scene === SCENES.length - 1 ? 0 : smooth(OUT[0], OUT[1], inside),
  };
}
