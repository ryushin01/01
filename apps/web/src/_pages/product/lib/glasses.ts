/**
 * 선글라스를 캔버스에 그리는 순수 로직(가상 착용). 상품의 렌더 값(모양·테 색·렌즈 색·금속)으로 그린다.
 * 카메라·TensorFlow와 떨어져 있어 단위 테스트로 좌표와 그리는 순서를 확인할 수 있다.
 */
import type { RenderSpec } from "@01/catalog";

// 렌더 값 가운데 선글라스 것만 골라낸 타입(Extract)
export type GlassesSpec = Extract<RenderSpec, { kind: "sunglasses" }>;
// 좌표 [x, y]. readonly 튜플이라 실수로 값을 바꿀 수 없다.
export type Point = readonly [number, number];

/**
 * 안경을 놓을 자리
 */
export interface Placement {
  // 두 눈 가운데(캔버스 좌표)
  x: number;
  y: number;
  // 두 눈을 잇는 선의 기울기(라디안). 고개를 기울이면 안경도 함께 기운다.
  angle: number;
  // 눈 사이 거리. 안경 크기의 기준이 된다(얼굴이 가까우면 커진다).
  span: number;
}

/**
 * 두 눈 위치로 안경을 놓을 자리를 정한다. 화면에서 왼쪽에 있는 눈이 먼저 오도록 정렬한다.
 */
export function placeGlasses(a: Point, b: Point): Placement {
  const [left, right] = a[0] <= b[0] ? [a, b] : [b, a];
  const dx = right[0] - left[0];
  const dy = right[1] - left[1];
  return {
    x: (left[0] + right[0]) / 2,
    y: (left[1] + right[1]) / 2,
    // atan2(dy, dx): 두 점을 잇는 선의 각도. hypot(dx, dy): 두 점 사이 거리(피타고라스)
    angle: Math.atan2(dy, dx),
    span: Math.hypot(dx, dy),
  };
}

// 렌즈 한 알의 크기(눈 사이 거리에 대한 비율)
const LENS: Record<GlassesSpec["shape"], { width: number; height: number }> = {
  square: { width: 0.9, height: 0.72 },
  rect: { width: 0.95, height: 0.5 },
  round: { width: 0.78, height: 0.78 },
  oval: { width: 0.88, height: 0.62 },
  cat: { width: 0.92, height: 0.62 },
  shield: { width: 1.05, height: 0.7 },
};

/**
 * 눈 사이 거리에 맞춘 렌즈 한 알의 실제 크기(px)
 */
export function lensSize(shape: GlassesSpec["shape"], span: number) {
  const lens = LENS[shape];
  return { width: lens.width * span, height: lens.height * span };
}

// 그리는 데 쓰는 캔버스 기능만 골라 둔 타입. 진짜 캔버스 전체가 아니어도 되므로 테스트에서 가짜로 바꾸기 쉽다.
export type Pen = Pick<
  CanvasRenderingContext2D,
  | "save"
  | "restore"
  | "translate"
  | "rotate"
  | "scale"
  | "beginPath"
  | "closePath"
  | "moveTo"
  | "quadraticCurveTo"
  | "ellipse"
  | "roundRect"
  | "arc"
  | "fill"
  | "stroke"
  | "fillStyle"
  | "strokeStyle"
  | "lineWidth"
  | "globalAlpha"
>;

// 금속 장식 색
const METAL: Record<GlassesSpec["accent"], string> = {
  silver: "#c9ccd1",
  gold: "#d4a94a",
  rose: "#d49a8a",
  black: "#1a1a1a",
};

/**
 * 렌즈 한 알의 윤곽을 그린다(원점이 렌즈 가운데).
 */
function lensPath(ctx: Pen, shape: GlassesSpec["shape"], w: number, h: number) {
  ctx.beginPath();
  if (shape === "round" || shape === "oval") {
    ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (shape === "cat") {
    // 고양이 눈: 바깥 위쪽 끝이 올라간 모양을 곡선 셋으로 그린다.
    ctx.moveTo(-w / 2, -h * 0.3);
    ctx.quadraticCurveTo(0, -h * 0.55, w / 2, -h * 0.62);
    ctx.quadraticCurveTo(w / 2, h * 0.5, 0, h / 2);
    ctx.quadraticCurveTo(-w / 2, h / 2, -w / 2, -h * 0.3);
  } else {
    // 사각·직사각: 모서리가 둥근 사각형(사각이 덜 둥글다)
    const r = shape === "square" ? h * 0.18 : h * 0.3;
    ctx.roundRect(-w / 2, -h / 2, w, h, r);
  }
  ctx.closePath();
}

/**
 * 캔버스에 선글라스를 그린다. 원점을 두 눈 가운데로 옮기고(translate) 눈을 잇는 선만큼 돌린(rotate) 뒤 그린다.
 * save/restore는 좌표계·색 같은 그리기 상태를 저장했다가 되돌리는 짝이다.
 */
export function drawGlasses(ctx: Pen, place: Placement, spec: GlassesSpec) {
  const { width, height } = lensSize(spec.shape, place.span);
  // 테 두께: 눈 사이 거리에 비례하되 너무 가늘어지지 않게 최소 2px
  const stroke = Math.max(2, place.span * 0.06 * spec.thickness);
  ctx.save();
  ctx.translate(place.x, place.y);
  ctx.rotate(place.angle);
  if (spec.shape === "shield") {
    // 실드형: 한 장으로 이어진 렌즈
    ctx.beginPath();
    ctx.roundRect(
      -(place.span + width) / 2,
      -height / 2,
      place.span + width,
      height,
      height * 0.35,
    );
    ctx.fillStyle = spec.lens;
    // 렌즈는 85% 불투명, 테는 투명 아세테이트일수록 옅게(1 - frameClarity)
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.globalAlpha = 1 - spec.frameClarity;
    ctx.lineWidth = stroke;
    ctx.strokeStyle = spec.frame;
    ctx.stroke();
  } else {
    // 그 밖의 모양: 왼쪽(-1)·오른쪽(1) 렌즈를 각각 그린다.
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate((side * place.span) / 2, 0);
      // 왼쪽은 좌우를 뒤집어 그린다(고양이 눈의 올라간 끝이 양쪽 모두 바깥을 향하게).
      if (side < 0) ctx.scale(-1, 1);
      lensPath(ctx, spec.shape, width, height);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = spec.lens;
      ctx.fill();
      ctx.globalAlpha = 1 - spec.frameClarity;
      ctx.lineWidth = stroke;
      ctx.strokeStyle = spec.frame;
      ctx.stroke();
      ctx.restore();
    }
    // 브리지: 두 렌즈를 잇는 코 위의 곡선
    ctx.globalAlpha = 1 - spec.frameClarity;
    ctx.beginPath();
    ctx.moveTo(-place.span / 2 + width / 2, -height * 0.15);
    ctx.quadraticCurveTo(0, -height * 0.35, place.span / 2 - width / 2, -height * 0.15);
    ctx.lineWidth = stroke * 0.8;
    ctx.strokeStyle = spec.frame;
    ctx.stroke();
  }
  // 관자놀이 쪽 금속 장식(작은 원 둘)
  ctx.globalAlpha = 1;
  ctx.fillStyle = METAL[spec.accent];
  for (const side of [-1, 1]) {
    const edge = side * (place.span / 2 + width / 2);
    ctx.beginPath();
    ctx.arc(edge - side * stroke, -height * 0.3, stroke * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
