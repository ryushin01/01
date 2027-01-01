/**
 * 사진 벽의 그림 모음(sheet) 규격. 그림을 만드는 스크립트(scripts/product-studio/render-wall.ts)와 화면이 함께 쓴다.
 * 멀리 볼 때는 384장이 든 작은 그림 하나, 가까이 볼 때는 카테고리마다 나눈 큰 그림을 쓴다.
 */
export const SHOTS = 8;
export const SMALL = { tile: 104, columns: 24, rows: 16 } as const;
export const LARGE = { tile: 288, columns: 8, rows: 8 } as const;

export const SMALL_SHEET = "/wall/all.webp";
export const largeSheet = (category: string) => `/wall/${category}.webp`;
