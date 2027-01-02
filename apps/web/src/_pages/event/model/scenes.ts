/**
 * 이벤트의 시간표. 단위는 화면 높이(1 = 한 화면을 굴린 만큼)이고, 원본과 같은 자리에 맞췄다(docs/EVENT-REFERENCE.md).
 */

// 무대의 길이. 끝까지 굴리면 첫 장면과 같은 그림이 되어 처음으로 이어진다.
export const LENGTH = 39.9;
export const END = LENGTH - 1;

export type SceneId = "spark" | "about" | "story" | "group";
// 물감 색 넷: 종이, 옅은 번짐, 짙은 번짐, 가장 짙은 곳. wash는 번짐의 세기(0이면 맨 종이)다.
export const SCENES: readonly {
  id: SceneId;
  paint: readonly [string, string, string, string];
  wash: number;
  seed: number;
}[] = [
  { id: "spark", paint: ["#f8eee6", "#f4d2d6", "#eebcc4", "#d9a3b8"], wash: 1, seed: 1 },
  { id: "about", paint: ["#f4d8d4", "#f4d8d4", "#f0cfcb", "#edc4be"], wash: 0, seed: 2 },
  { id: "story", paint: ["#f2e0e8", "#edcbdc", "#e9c2d7", "#f7ece8"], wash: 0.9, seed: 3 },
  { id: "group", paint: ["#e3dddd", "#e3dddd", "#ddd5d5", "#d6cbcb"], wash: 0, seed: 4 },
];
// 가운데에서 번져 다음 장면으로 바뀌는 구간. 마지막은 첫 장면으로 돌아간다.
export const BURNS: readonly (readonly [number, number])[] = [
  [1.35, 3.2],
  [6.9, 8.6],
  [24.9, 26],
  [35.4, 37.4],
];
// 아이콘 안으로 파고드는 구간. 지나면 유리 테두리가 화면 밖으로 나가 있다.
export const DIVE = [0, 1] as const;

type Span = readonly [number, number];
export interface Beat {
  in: Span;
  out: Span;
  // 글 아래 단추가 나타나는 구간
  act?: Span;
}
export const TEXTS = {
  about1: { in: [1.85, 3.5], out: [3.7, 4.6] },
  about2: { in: [4.6, 5.8], out: [6.8, 7.6], act: [5.2, 5.5] },
  story1: { in: [8.1, 9], out: [12.1, 13.2] },
  story2: { in: [13.2, 14.1], out: [17, 18] },
  story3: { in: [19.2, 20.5], out: [24.1, 25.3], act: [22.5, 23] },
  group: { in: [25.4, 27], out: [29.9, 30.9], act: [27, 27.4] },
  cards: { in: [30.9, 31.5], out: [33.7, 34.3] },
} as const satisfies Record<string, Beat>;

// 작은 제목(위)과 꼬리말(아래)이 보이는 구간
export const HEADS: readonly Beat[] = [
  { in: [1.2, 1.6], out: [7.3, 7.8] },
  { in: [7.9, 8.3], out: [24.2, 24.5] },
  { in: [24.5, 24.8], out: [29.8, 30.3] },
  { in: [30.9, 31.4], out: [33.8, 34.3] },
];

// 왼쪽 점이 가리키는 자리: 첫 장면, 소개, 이야기, 모음, 할인 목록
export const STOPS: readonly number[] = [0, 3.6, 9.2, 28, 32.5];
// 혼자 지나가는 상품 넷: 나타나는 구간과 지나는 길. 자리는 가운데에서 떨어진 정도(화면 크기에 대한 비율),
// tall은 화면 높이에 대한 크기다. 처음·중간·끝의 값으로 적었다.
export const PASSES: readonly {
  span: Span;
  x: readonly [number, number, number];
  y: readonly [number, number, number];
  tall: readonly [number, number, number];
}[] = [
  { span: [8.5, 10], x: [0, -0.16, -0.5], y: [-0.03, 0.06, 0.2], tall: [0.14, 0.36, 0.72] },
  { span: [10.4, 12.2], x: [-0.04, -0.11, -0.45], y: [-0.11, -0.07, 0], tall: [0.15, 0.42, 0.8] },
  { span: [12.8, 14.9], x: [-0.02, 0.05, 0.3], y: [0.05, 0.08, 0.3], tall: [0.15, 0.46, 1.6] },
  { span: [15.8, 17.7], x: [0.06, -0.04, -0.3], y: [-0.17, -0.12, -0.05], tall: [0.15, 0.4, 0.9] },
];
export const PATH: Span = [20.1, 21.2];
export const WALK: Span = [20.8, 25.7];
export const BOUQUET = { in: [25, 26.5], blur: [29.7, 31.4], clear: [34.2, 35.5] } as const;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
/** from에서 to로 가는 동안 0에서 1로 부드럽게 오른다. */
export function smooth(from: number, to: number, value: number): number {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}
/** 일정한 빠르기로 0에서 1로 */
export const linear = ([from, to]: Span, value: number): number =>
  clamp((value - from) / (to - from));

/** 지금 장면과 다음 장면, 다음으로 타들어 간 정도 */
export function sceneAt(position: number) {
  const index = BURNS.findIndex(([, to]) => position < to);
  const from = Math.max(index, 0);
  const burn = BURNS[index];
  return {
    from,
    to: (from + 1) % SCENES.length,
    burn: burn ? linear(burn, position) : 0,
  };
}

/** 글이 나타난 정도와 사라진 정도 */
export function beatAt(beat: Beat, position: number) {
  return { enter: linear(beat.in, position), leave: linear(beat.out, position) };
}

/** 왼쪽 점 가운데 지금 자리 */
export function stopAt(position: number): number {
  if (position > 35.3) return 0;
  const edges = [2.6, 8.7, 24.8, 31];
  return edges.filter((edge) => position >= edge).length;
}

/** 처음·중간·끝 값을 지나는 곡선 위의 값 */
export const along = ([start, middle, end]: readonly [number, number, number], t: number) =>
  t < 0.5 ? start + (middle - start) * t * 2 : middle + (end - middle) * (t * 2 - 1) ** 1.6;

// 걸어오는 상품이 코앞을 지나는 자리: 첫 상품과 그다음부터의 사이
const ARRIVE = 22.6;
const APART = 0.22;
/**
 * 길 양쪽을 걸어오는 order번째 상품의 크기(화면 높이에 대한 비율)와 발 자리(화면 위에서부터), 옆으로 떨어진 정도.
 * 아직 멀거나 지나갔으면 null
 */
export function walkerAt(order: number, position: number) {
  const depth = 1 + (ARRIVE + order * APART - position) * 1.2;
  if (position < WALK[0] || depth > 3.1 || depth < 0.55) return null;
  const tall = 0.66 / depth;
  return { depth, tall, foot: 0.35 + 0.82 * tall, side: 0.5 * tall - 0.01 };
}
