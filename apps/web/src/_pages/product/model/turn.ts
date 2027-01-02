/**
 * 상품을 한 바퀴 돌려 보는 그림(public/turn/<slug>.webp)의 모양. 촬영 도구와 화면이 함께 쓴다.
 */
export const TURN = { frames: 16, columns: 4, size: 640 } as const;

/** 몇 칸을 돌렸는지 → 그 각도의 장면 번호. 거꾸로 돌리거나 한 바퀴를 넘어도 이어진다. */
export const frameOf = (turned: number) =>
  ((Math.round(turned) % TURN.frames) + TURN.frames) % TURN.frames;

/** 이어 붙인 그림에서 그 장면이 보이게 하는 background-position */
export function framePosition(frame: number): string {
  const last = TURN.columns - 1;
  const column = frame % TURN.columns;
  const row = Math.floor(frame / TURN.columns);
  return `${(column / last) * 100}% ${(row / last) * 100}%`;
}
