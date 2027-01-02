/**
 * 이벤트의 시간표: 굴린 자리에 따라 어떤 장면이 보이고, 끝에서 처음으로 이어지는지.
 */
import { expect, test } from "bun:test";
import {
  BURNS,
  beatAt,
  END,
  SCENES,
  STOPS,
  sceneAt,
  stopAt,
  TEXTS,
  WALK,
  walkerAt,
} from "./scenes";

test("장면 넷이 차례로 번져 바뀌고, 끝에서는 첫 장면으로 돌아온다", () => {
  expect(sceneAt(0)).toEqual({ from: 0, to: 1, burn: 0 });
  expect(sceneAt(5)).toEqual({ from: 1, to: 2, burn: 0 });
  expect(sceneAt(33)).toEqual({ from: 3, to: 0, burn: 0 });
  expect(sceneAt(END)).toEqual({ from: 0, to: 1, burn: 0 });
  for (const [at, [from, to]] of BURNS.entries()) {
    expect(sceneAt((from + to) / 2)).toEqual({
      from: at,
      to: (at + 1) % SCENES.length,
      burn: expect.closeTo(0.5),
    });
  }
});

test("글은 다 나타난 뒤에 사라지고, 앞뒤 글이 함께 또렷한 때가 없다", () => {
  const beats = Object.values(TEXTS);
  for (const beat of beats) expect(beat.in[1]).toBeLessThan(beat.out[0]);
  for (let at = 0; at < END; at += 0.05) {
    const clear = beats.filter((beat) => {
      const { enter, leave } = beatAt(beat, at);
      return enter > 0.6 && leave < 0.4;
    });
    expect(clear.length).toBeLessThanOrEqual(1);
  }
});

test("왼쪽 점을 누르면 가는 자리는 그 점이 가리키는 장면 안이다", () => {
  for (const [index, at] of STOPS.entries()) expect(stopAt(at)).toBe(index);
  // 처음으로 이어지는 끝에서는 다시 첫 점
  expect(stopAt(END)).toBe(0);
});

test("걸어오는 상품은 차례대로 멀리서 나타나 코앞을 지나 사라진다", () => {
  expect(walkerAt(0, WALK[0] - 0.1)).toBeNull();
  const front = walkerAt(0, 22.2);
  const behind = walkerAt(1, 22.2);
  // 뒤에 오는 상품은 더 작고 가운데에 가깝다
  expect(front?.tall ?? 0).toBeGreaterThan(behind?.tall ?? 1);
  expect(front?.side ?? 0).toBeGreaterThan(behind?.side ?? 1);
  for (let order = 0; order < 12; order++) expect(walkerAt(order, WALK[1])).toBeNull();
});
