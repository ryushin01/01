import type { RenderSpec } from "@01/catalog";

export type GlassesSpec = Extract<RenderSpec, { kind: "sunglasses" }>;
export type Point = readonly [number, number];

export interface Placement {
  /** 두 눈 가운데(캔버스 좌표) */
  x: number;
  y: number;
  /** 두 눈을 잇는 선의 기울기(라디안) */
  angle: number;
  /** 눈 사이 거리. 안경 크기의 기준 */
  span: number;
}

/** 두 눈 위치로 안경을 놓을 자리를 정한다. 화면 왼쪽 눈이 먼저 오도록 정렬한다. */
export function placeGlasses(a: Point, b: Point): Placement {
  const [left, right] = a[0] <= b[0] ? [a, b] : [b, a];
  const dx = right[0] - left[0];
  const dy = right[1] - left[1];
  return {
    x: (left[0] + right[0]) / 2,
    y: (left[1] + right[1]) / 2,
    angle: Math.atan2(dy, dx),
    span: Math.hypot(dx, dy),
  };
}

/** 렌즈 한 알의 크기(눈 사이 거리에 대한 비율) */
const LENS: Record<GlassesSpec["shape"], { width: number; height: number }> = {
  square: { width: 0.9, height: 0.72 },
  rect: { width: 0.95, height: 0.5 },
  round: { width: 0.78, height: 0.78 },
  oval: { width: 0.88, height: 0.62 },
  cat: { width: 0.92, height: 0.62 },
  shield: { width: 1.05, height: 0.7 },
};

export function lensSize(shape: GlassesSpec["shape"], span: number) {
  const lens = LENS[shape];
  return { width: lens.width * span, height: lens.height * span };
}

/** 그리는 데 쓰는 캔버스 기능만 골라 둔 타입(테스트에서 가짜로 바꾸기 쉽게) */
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

const METAL: Record<GlassesSpec["accent"], string> = {
  silver: "#c9ccd1",
  gold: "#d4a94a",
  rose: "#d49a8a",
  black: "#1a1a1a",
};

function lensPath(ctx: Pen, shape: GlassesSpec["shape"], w: number, h: number) {
  ctx.beginPath();
  if (shape === "round" || shape === "oval") {
    ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (shape === "cat") {
    // 바깥 위쪽 끝이 올라간 고양이 눈 모양
    ctx.moveTo(-w / 2, -h * 0.3);
    ctx.quadraticCurveTo(0, -h * 0.55, w / 2, -h * 0.62);
    ctx.quadraticCurveTo(w / 2, h * 0.5, 0, h / 2);
    ctx.quadraticCurveTo(-w / 2, h / 2, -w / 2, -h * 0.3);
  } else {
    const r = shape === "square" ? h * 0.18 : h * 0.3;
    ctx.roundRect(-w / 2, -h / 2, w, h, r);
  }
  ctx.closePath();
}

/** 캔버스에 선글라스를 그린다. 원점은 두 눈 가운데, x축은 눈을 잇는 선. */
export function drawGlasses(ctx: Pen, place: Placement, spec: GlassesSpec) {
  const { width, height } = lensSize(spec.shape, place.span);
  const stroke = Math.max(2, place.span * 0.06 * spec.thickness);
  ctx.save();
  ctx.translate(place.x, place.y);
  ctx.rotate(place.angle);
  if (spec.shape === "shield") {
    // 한 장으로 이어진 렌즈
    ctx.beginPath();
    ctx.roundRect(
      -(place.span + width) / 2,
      -height / 2,
      place.span + width,
      height,
      height * 0.35,
    );
    ctx.fillStyle = spec.lens;
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.globalAlpha = 1 - spec.frameClarity;
    ctx.lineWidth = stroke;
    ctx.strokeStyle = spec.frame;
    ctx.stroke();
  } else {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate((side * place.span) / 2, 0);
      // 고양이 눈은 바깥쪽이 올라가도록 좌우를 뒤집는다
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
    // 브리지
    ctx.globalAlpha = 1 - spec.frameClarity;
    ctx.beginPath();
    ctx.moveTo(-place.span / 2 + width / 2, -height * 0.15);
    ctx.quadraticCurveTo(0, -height * 0.35, place.span / 2 - width / 2, -height * 0.15);
    ctx.lineWidth = stroke * 0.8;
    ctx.strokeStyle = spec.frame;
    ctx.stroke();
  }
  // 관자놀이 쪽 금속 장식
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
