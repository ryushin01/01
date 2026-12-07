/**
 * slug 목록 스토어 테스트: 최대 개수, 맨 앞으로 옮기기, 깨진 저장값 무시
 */
import { expect, test } from "bun:test";
import { createSlugListStore } from "./slug-list-store";

test("touch는 맨 앞으로 옮기고 최대 개수를 넘으면 오래된 것을 버린다", () => {
  const store = createSlugListStore("test-recent", 3);
  for (const slug of ["a", "b", "c", "d"]) store.touch(slug);
  expect([...store.state.slugs]).toEqual(["d", "c", "b"]);
  store.touch("b");
  expect([...store.state.slugs]).toEqual(["b", "d", "c"]);
});

test("toggle은 있으면 빼고 없으면 넣는다", () => {
  const store = createSlugListStore("test-wish", 10);
  store.toggle("a");
  store.toggle("b");
  store.toggle("a");
  expect([...store.state.slugs]).toEqual(["b"]);
});

test("저장값이 약속한 모양이 아니면 빈 목록으로 시작한다", () => {
  window.localStorage.setItem("test-broken", JSON.stringify(["ok", "<script>"]));
  const store = createSlugListStore("test-broken", 10);
  store.start();
  expect([...store.state.slugs]).toEqual([]);
});
