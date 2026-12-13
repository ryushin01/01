/**
 * glTF 모델 폴더 찾기 테스트: public/3d에 파일을 넣기만 하면 이름(자리)별 주소가 잡히는지 확인한다.
 */
import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { findModelFiles } from "./model-files";

let dir = "";
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "01-3d-"));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

test("폴더가 없으면 빈 목록을 돌려준다(기본 표현을 그대로 쓴다)", () => {
  expect(findModelFiles(join(dir, "없음"))).toEqual({});
});

test(".glb와 .gltf를 파일 이름(자리)별 주소로 찾는다", () => {
  writeFileSync(join(dir, "shop-planet.glb"), "x");
  writeFileSync(join(dir, "event-rings.gltf"), "{}");
  utimesSync(join(dir, "shop-planet.glb"), 1000, 1000);
  const files = findModelFiles(dir);
  // 같은 이름으로 바꿔 넣어도 브라우저 캐시를 피하도록 수정 시각을 붙인다.
  expect(files["shop-planet"]).toBe("/3d/shop-planet.glb?v=1000000");
  expect(files["event-rings"]).toMatch(/^\/3d\/event-rings\.gltf\?v=\d+$/);
});

test("같은 자리에 둘 다 있으면 .glb를 고르고, 다른 파일·대문자 확장자는 다룬다", () => {
  writeFileSync(join(dir, "event-home.gltf"), "{}");
  writeFileSync(join(dir, "event-home.glb"), "x");
  writeFileSync(join(dir, "event-ties.GLB"), "x");
  writeFileSync(join(dir, "README.md"), "#");
  writeFileSync(join(dir, "scene.bin"), "x");
  const files = findModelFiles(dir);
  expect(files["event-home"]).toStartWith("/3d/event-home.glb?v=");
  expect(files["event-ties"]).toStartWith("/3d/event-ties.GLB?v=");
  expect(Object.keys(files).sort()).toEqual(["event-home", "event-ties"]);
});
