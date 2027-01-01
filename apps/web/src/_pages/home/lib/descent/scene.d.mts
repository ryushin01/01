import type { IntroRegion } from "../../config/region";

export interface Descent {
  /** p: 진행(0~1), since: 로딩이 걷힌 뒤 지난 초, seconds: 흐르는 시각(초) */
  draw: (p: number, since: number, seconds: number) => void;
  dispose: () => void;
}

export function createDescent(options: {
  canvas: HTMLCanvasElement;
  region: IntroRegion;
  onLoad: (ratio: number) => void;
}): Promise<Descent>;
