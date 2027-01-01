/**
 * 사진 벽의 순서와 자리. 화면을 모르는 순수 계산만 둔다.
 * 벽은 세로 ROWS줄, 가로 COLUMNS칸이 위아래·좌우로 끝없이 이어진다. 한 기준으로 늘어놓은 차례대로 왼쪽 칸부터 채우므로
 * 가로로 움직이면 값(가격·카테고리·색·스타일)이 차례로 바뀌고, 다이얼의 눈금도 함께 돈다.
 */
import { CATEGORIES, type Product, STYLES, salePrice } from "@01/catalog";
import { LARGE, SHOTS, SMALL } from "./sheet";
import { TONES, type Tone, toneOf } from "./tone";

export const ROWS = 12;
export const COLUMNS = 32;
export const CRITERIA = ["price", "category", "tone", "style"] as const;
export type Criterion = (typeof CRITERIA)[number];

export interface Photo {
  // 주소(#)에 쓰는 이름
  id: string;
  product: Product;
  shot: number;
  price: number;
  tone: Tone;
  // 작은 그림 모음·큰 그림 모음에서 잘라 올 왼쪽 위 자리(px)
  small: { x: number; y: number };
  large: { x: number; y: number };
}

/** 그림 모음을 만든 차례(카탈로그 차례)와 같은 차례로 사진 384장을 만든다. */
export function photosOf(products: readonly Product[]): Photo[] {
  const seen = new Map<string, number>();
  return products.flatMap((product, at) => {
    const within = seen.get(product.category) ?? 0;
    seen.set(product.category, within + 1);
    return Array.from({ length: SHOTS }, (_, shot) => {
      const s = at * SHOTS + shot;
      const l = within * SHOTS + shot;
      return {
        id: `${product.slug}-${shot + 1}`,
        product,
        shot,
        price: salePrice(product),
        tone: toneOf(product),
        small: {
          x: (s % SMALL.columns) * SMALL.tile,
          y: Math.floor(s / SMALL.columns) * SMALL.tile,
        },
        large: {
          x: (l % LARGE.columns) * LARGE.tile,
          y: Math.floor(l / LARGE.columns) * LARGE.tile,
        },
      };
    });
  });
}

// 같은 값 안에서는 같은 상품의 여러 각도가 나란히 붙지 않게 고르게 섞는다(늘 같은 결과).
const scatter = (photo: Photo, index: number) => ((index * 149 + photo.shot * 61) % 389) / 389;

/** 그 기준에서 사진이 든 묶음의 번호. 가격은 묶음 없이 값 그대로 쓴다. */
export function groupOf(photo: Photo, criterion: Criterion): number {
  switch (criterion) {
    case "price":
      return photo.price;
    case "category":
      return CATEGORIES.indexOf(photo.product.category);
    case "tone":
      return TONES.indexOf(photo.tone);
    case "style":
      return STYLES.indexOf(photo.product.styles[0] ?? "minimal");
  }
}

/** 기준에 따라 늘어놓은 사진의 차례 */
export function arrange(photos: readonly Photo[], criterion: Criterion): Photo[] {
  return photos
    .map((photo, index) => ({ photo, mix: scatter(photo, index) }))
    .sort((a, b) => groupOf(a.photo, criterion) - groupOf(b.photo, criterion) || a.mix - b.mix)
    .map(({ photo }) => photo);
}

export const wrap = (value: number, size: number) => ((value % size) + size) % size;

/** 벽의 칸(끝없이 이어지는 좌표)에 놓인 사진의 차례 번호 */
export const indexAt = (column: number, row: number) =>
  wrap(column, COLUMNS) * ROWS + wrap(row, ROWS);

/** 지금 보는 곳에서 가장 가까운, 그 사진이 놓인 칸 */
export function placeOf(index: number, near: { x: number; y: number }) {
  const closest = (home: number, from: number, size: number) =>
    home + Math.round((from - home) / size) * size;
  return {
    x: closest(Math.floor(index / ROWS), near.x, COLUMNS),
    y: closest(index % ROWS, near.y, ROWS),
  };
}

/** 다이얼 눈금 가운데 글자를 적을 칸: 묶음이 시작하는 칸(가격은 네 칸마다) */
export function dialMarks(
  ordered: readonly Photo[],
  criterion: Criterion,
): { column: number; photo: Photo }[] {
  const marks: { column: number; photo: Photo }[] = [];
  let last = -1;
  for (let column = 0; column < COLUMNS; column++) {
    const photo = ordered[column * ROWS];
    if (!photo) continue;
    const group = criterion === "price" ? Math.floor(column / 4) : groupOf(photo, criterion);
    if (group !== last) marks.push({ column, photo });
    last = group;
  }
  return marks;
}
