/**
 * 선글라스 그리기 로직 테스트. 진짜 캔버스 대신 "어떤 그리기 명령이 불렸는지 적어 두는 가짜 펜"을 넘겨 확인한다.
 */
import { expect, test } from "bun:test";
import { drawGlasses, type GlassesSpec, lensSize, type Pen, placeGlasses } from "./glasses";

// 테스트용 선글라스 값
const spec: GlassesSpec = {
  kind: "sunglasses",
  shape: "square",
  frame: "#0d0d0f",
  frameClarity: 0,
  lens: "#141414",
  accent: "silver",
  thickness: 1.4,
};

/** 호출한 그리기 명령 이름만 모으는 가짜 캔버스 */
/**
 * 가짜 펜: 불린 메서드 이름을 차례로 기록한다. Pen 타입(필요한 메서드만 모은 타입) 덕분에 캔버스 전체를 흉내 낼 필요가 없다.
 */
function recordingPen() {
  const calls: string[] = [];
  const note = (name: string) => () => {
    calls.push(name);
  };
  const pen: Pen = {
    save: note("save"),
    restore: note("restore"),
    translate: note("translate"),
    rotate: note("rotate"),
    scale: note("scale"),
    beginPath: note("beginPath"),
    closePath: note("closePath"),
    moveTo: note("moveTo"),
    quadraticCurveTo: note("quadraticCurveTo"),
    ellipse: note("ellipse"),
    roundRect: note("roundRect"),
    arc: note("arc"),
    fill: note("fill"),
    stroke: note("stroke"),
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    globalAlpha: 1,
  };
  return { pen, calls };
}

test("두 눈의 가운데·기울기·거리로 안경 자리를 정한다", () => {
  const place = placeGlasses([100, 100], [200, 100]);
  expect(place).toEqual({ x: 150, y: 100, angle: 0, span: 100 });
});

test("눈 순서가 바뀌어도 같은 자리를 돌려준다", () => {
  expect(placeGlasses([200, 110], [100, 90])).toEqual(placeGlasses([100, 90], [200, 110]));
  expect(placeGlasses([100, 90], [200, 110]).angle).toBeCloseTo(Math.atan2(20, 100));
});

test("렌즈 크기는 눈 사이 거리에 비례한다", () => {
  expect(lensSize("round", 100)).toEqual({ width: 78, height: 78 });
  expect(lensSize("round", 200).width).toBe(156);
});

test("모양마다 맞는 렌즈를 그린다", () => {
  const place = placeGlasses([100, 100], [200, 100]);
  const draw = (shape: GlassesSpec["shape"]) => {
    const { pen, calls } = recordingPen();
    drawGlasses(pen, place, { ...spec, shape });
    return calls;
  };
  expect(draw("round").filter((c) => c === "ellipse")).toHaveLength(2);
  expect(draw("square").filter((c) => c === "roundRect")).toHaveLength(2);
  expect(draw("cat")).toContain("quadraticCurveTo");
  // 방패형은 렌즈 한 장
  expect(draw("shield").filter((c) => c === "roundRect")).toHaveLength(1);
  // 관자놀이 장식 두 개
  expect(draw("oval").filter((c) => c === "arc")).toHaveLength(2);
});
