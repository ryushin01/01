/**
 * 이벤트 장면의 차례: 스크롤 위치에 따라 어떤 장면이 보이고 언제 다음 장면으로 타들어 가는지.
 */
import { expect, test } from "bun:test";
import { PALETTES, SCENES, sceneAt, wordsAt } from "./scenes";

test("장면은 불꽃, 이야기, 카테고리 여섯이고 저마다 색이 있다", () => {
  expect(SCENES).toHaveLength(8);
  for (const scene of SCENES) expect(PALETTES[scene]).toHaveLength(4);
});

test("장면 앞부분에서는 타지 않고, 끝에서 다음 장면으로 다 타들어 간다", () => {
  expect(sceneAt(2.3)).toEqual({ index: 2, inside: expect.closeTo(0.3), burn: 0 });
  expect(sceneAt(2.999).burn).toBeGreaterThan(0.99);
});

test("처음보다 위, 마지막보다 아래에서도 장면이 비지 않는다", () => {
  expect(sceneAt(-1).index).toBe(0);
  expect(sceneAt(99)).toEqual({ index: 7, inside: 1, burn: 0 });
});

test("글은 다 나타난 뒤에 사라지고, 마지막 장면의 글은 남는다", () => {
  expect(wordsAt(3, 3)).toEqual({ enter: 0, leave: 0 });
  expect(wordsAt(3, 3.4)).toEqual({ enter: 1, leave: 0 });
  expect(wordsAt(3, 3.8)).toEqual({ enter: 1, leave: 1 });
  expect(wordsAt(7, 9).leave).toBe(0);
});
