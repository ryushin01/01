/**
 * 사진 벽 그리기와 움직임. 캔버스 하나에 사진 벽과 반원 다이얼의 눈금을 그리고, 끌기·굴림·두 손가락·다이얼 돌리기를 받는다.
 * 화면 글자와 버튼은 React(ui/photo-wall.tsx)가 맡고, 여기서는 지금 고른 사진이 바뀔 때만 알려 준다.
 */
import { LARGE, largeSheet, SMALL, SMALL_SHEET } from "../model/sheet";
import { COLUMNS, indexAt, type Photo, placeOf, ROWS, wrap } from "../model/wall";

export interface Mark {
  column: number;
  text: string;
}

interface Options {
  canvas: HTMLCanvasElement;
  calm: boolean;
  onPick: (photo: Photo) => void;
  onOpen: (photo: Photo) => void;
  // 다이얼 한 칸을 지날 때(소리)
  onTick: () => void;
}

// 사진 한 장의 가로세로 비와 사진 사이 틈(px), 다이얼 한 칸의 각(라디안)
const RATIO = 1.28;
const GAP = 4;
const STEP = (5.4 * Math.PI) / 180;
const MAX_TILE = 230;

/** 화면 크기에 맞춘 다이얼: 원의 반지름, 가운데, 화면에 보이는 높이 */
export function dialOf(width: number, height: number) {
  const narrow = width < 700;
  const rise = narrow ? 178 : Math.min(230, height * 0.27);
  const half = narrow ? width * 0.66 : Math.min(width * 0.36, 620);
  // 폭 2×half, 높이 rise인 활꼴의 반지름
  const radius = (half * half + rise * rise) / (2 * rise);
  return { radius, x: width / 2, y: height - rise + radius, top: height - rise };
}

export function createWall({ canvas, calm, onPick, onOpen, onTick }: Options) {
  const pen = canvas.getContext("2d");
  if (!pen) return null;
  const sheets = new Map<string, HTMLImageElement>();
  const sheet = (src: string) => {
    let image = sheets.get(src);
    if (!image) {
      image = new Image();
      image.decoding = "async";
      image.src = src;
      image.onload = wake;
      sheets.set(src, image);
    }
    return image.complete && image.naturalWidth > 0 ? image : null;
  };

  let photos: readonly Photo[] = [];
  let marks: readonly Mark[] = [];
  let colors = { paper: "#faf8f3", ink: "#111111", soft: "#6b665e", needle: "#c6512e" };
  let font = "sans-serif";
  let width = 0;
  let height = 0;
  let density = 1;
  // 가운데 칸(소수)과 사진 한 장의 폭. want는 가려는 값, at은 지금 값
  const want = { x: 16, y: 6, tile: 48, dial: 16, fade: 0 };
  const at = { ...want };
  const speed = { x: 0, y: 0 };
  let hover: { x: number; y: number } | null = null;
  let picked: { x: number; y: number } = { x: 16, y: 6 };
  let showFrame = false;
  let moved = false;
  let frame = 0;
  let before = 0;
  let paused = false;

  const smallest = () => Math.max(34, height / (ROWS - 1) / RATIO, width / (COLUMNS - 2));
  // 벽의 가운데는 다이얼을 뺀 빈 곳의 가운데
  const middle = () => dialOf(width, height).top / 2 + 24;
  const toWall = (px: number, py: number) => ({
    x: at.x + (px - width / 2) / at.tile,
    y: at.y + (py - middle()) / (at.tile * RATIO),
  });
  const onDial = (px: number, py: number) => {
    const dial = dialOf(width, height);
    return Math.hypot(px - dial.x, py - dial.y) < dial.radius;
  };
  const photoAt = (place: { x: number; y: number }) => photos[indexAt(place.x, place.y)];

  function pick(place: { x: number; y: number }) {
    const same = place.x === picked.x && place.y === picked.y;
    picked = place;
    const photo = photoAt(place);
    if (photo && !same) onPick(photo);
  }

  function wake() {
    if (!frame && !paused) {
      before = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function tick(now: number) {
    frame = 0;
    const step = Math.min(0.05, (now - before) / 1000);
    before = now;
    if (!pointers.size) {
      want.x += speed.x * step;
      want.y += speed.y * step;
      const drag = Math.exp(-step * 4.2);
      speed.x *= drag;
      speed.y *= drag;
    }
    want.fade = hover ? 1 : 0;
    if (!hover && (moved || Math.abs(speed.x) + Math.abs(speed.y) > 0.05))
      pick({ x: Math.round(want.x), y: Math.round(want.y) });
    want.dial = hover ? hover.x : want.x;
    let rest = 0;
    for (const key of ["x", "y", "tile", "dial", "fade"] as const) {
      const ease = calm ? 1 : 1 - Math.exp(-step * (key === "dial" ? 7 : key === "fade" ? 9 : 12));
      const gap = want[key] - at[key];
      const last = Math.round(at.dial);
      at[key] = Math.abs(gap) < 0.0008 ? want[key] : at[key] + gap * ease;
      if (key === "dial" && Math.round(at.dial) !== last) onTick();
      rest += Math.abs(want[key] - at[key]);
    }
    draw();
    if (rest > 0 || pointers.size || Math.abs(speed.x) + Math.abs(speed.y) > 0.02) wake();
  }

  function draw() {
    if (!pen || !width) return;
    pen.setTransform(density, 0, 0, density, 0, 0);
    pen.fillStyle = colors.paper;
    pen.fillRect(0, 0, width, height);
    const w = at.tile;
    const h = w * RATIO;
    const gap = Math.min(GAP, w * 0.05);
    const corner = Math.min(5, w * 0.05);
    const top = middle();
    const from = { x: Math.floor(at.x - width / 2 / w - 0.5), y: Math.floor(at.y - top / h - 0.5) };
    const to = {
      x: Math.ceil(at.x + width / 2 / w + 0.5),
      y: Math.ceil(at.y + (height - top) / h + 0.5),
    };
    const near = w * density > 120;
    const all = sheet(SMALL_SHEET);
    for (let row = from.y; row <= to.y; row++)
      for (let column = from.x; column <= to.x; column++) {
        const photo = photoAt({ x: column, y: row });
        if (!photo) continue;
        const lit = hover && hover.x === column && hover.y === row;
        const left = width / 2 + (column - at.x - 0.5) * w + gap / 2;
        const up = top + (row - at.y - 0.5) * h + gap / 2;
        const big = near ? sheet(largeSheet(photo.product.category)) : null;
        const image = big ?? all;
        if (!image) continue;
        const { tile } = big ? LARGE : SMALL;
        const { x, y } = big ? photo.large : photo.small;
        // 정사각형 그림의 가운데를 세로로 긴 칸에 맞춰 자른다.
        const cut = tile / RATIO;
        pen.globalAlpha = lit ? 1 : 1 - at.fade * 0.62;
        pen.beginPath();
        pen.roundRect(left, up, w - gap, h - gap, corner);
        pen.save();
        pen.clip();
        pen.drawImage(
          image,
          x + (tile - cut) / 2,
          y + 1,
          cut,
          tile - 2,
          left,
          up,
          w - gap,
          h - gap,
        );
        pen.restore();
        if (showFrame && picked.x === column && picked.y === row) {
          pen.globalAlpha = 1;
          pen.strokeStyle = colors.paper;
          pen.lineWidth = 7;
          pen.stroke();
          pen.strokeStyle = colors.needle;
          pen.lineWidth = 3;
          pen.stroke();
        }
      }
    pen.globalAlpha = 1;
    drawDial();
  }

  function drawDial() {
    if (!pen) return;
    const dial = dialOf(width, height);
    pen.fillStyle = colors.paper;
    pen.beginPath();
    pen.arc(dial.x, dial.y, dial.radius, 0, Math.PI * 2);
    pen.fill();
    const reach = Math.acos(Math.max(-1, (dial.y - height) / dial.radius));
    pen.textAlign = "center";
    pen.textBaseline = "top";
    pen.font = `500 ${width < 700 ? 11 : 12.5}px ${font}`;
    const turn = (angle: number, paint: () => void) => {
      pen.save();
      pen.translate(dial.x, dial.y);
      pen.rotate(angle);
      pen.translate(0, -dial.radius);
      paint();
      pen.restore();
    };
    // 잔눈금: 한 칸을 다섯으로
    const first = Math.ceil((at.dial - reach / STEP) * 5);
    pen.fillStyle = colors.soft;
    for (let k = first; k <= (at.dial + reach / STEP) * 5; k++) {
      const major = k % 5 === 0;
      turn((k / 5 - at.dial) * STEP, () => {
        pen.globalAlpha = major ? 0.9 : 0.4;
        pen.fillRect(-0.5, 8, 1, major ? 9 : 5);
      });
    }
    pen.globalAlpha = 1;
    pen.fillStyle = colors.soft;
    const narrow = width < 700;
    for (const mark of marks) {
      const column = mark.column + Math.round((at.dial - mark.column) / COLUMNS) * COLUMNS;
      const angle = (column - at.dial) * STEP;
      // 가운데 큰 글자와 겹치지 않게 바늘 바로 아래의 눈금 글자는 옅게
      if (Math.abs(angle) > reach) continue;
      turn(angle, () => {
        pen.globalAlpha = Math.min(1, Math.max(narrow ? 0.25 : 0.35, Math.abs(angle) * 9));
        pen.fillText(mark.text, 0, 22);
      });
    }
    pen.globalAlpha = 1;
    pen.fillStyle = colors.needle;
    pen.beginPath();
    pen.moveTo(dial.x - 6, dial.top - 7);
    pen.lineTo(dial.x + 6, dial.top - 7);
    pen.lineTo(dial.x, dial.top + 5);
    pen.fill();
  }

  // ── 손가락과 마우스
  const pointers = new Map<number, { x: number; y: number }>();
  let start = { x: 0, y: 0 };
  let last = { x: 0, y: 0, time: 0 };
  let turning = false;
  let pinch = 0;
  const listeners = new AbortController();
  const on = <K extends keyof HTMLElementEventMap>(
    name: K,
    run: (event: HTMLElementEventMap[K]) => void,
    passive = true,
  ) => canvas.addEventListener(name, run, { signal: listeners.signal, passive });
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const zoomTo = (tile: number, px: number, py: number) => {
    const next = Math.min(MAX_TILE, Math.max(smallest(), tile));
    // 손가락 아래의 사진이 그 자리에 남게 가운데를 옮긴다.
    want.x += (px - width / 2) * (1 / want.tile - 1 / next);
    want.y += ((py - middle()) / RATIO) * (1 / want.tile - 1 / next);
    want.tile = next;
    wake();
  };

  on("pointerdown", (event) => {
    if (event.button) return;
    canvas.setPointerCapture(event.pointerId);
    const point = { x: event.offsetX, y: event.offsetY };
    pointers.set(event.pointerId, point);
    hover = null;
    speed.x = 0;
    speed.y = 0;
    if (pointers.size === 1) {
      start = point;
      last = { ...point, time: event.timeStamp };
      moved = false;
      turning = onDial(point.x, point.y);
    } else pinch = spread();
    wake();
  });
  on("pointermove", (event) => {
    const point = { x: event.offsetX, y: event.offsetY };
    if (!pointers.has(event.pointerId)) {
      if (event.pointerType !== "mouse") return;
      const place = toWall(point.x, point.y);
      hover = onDial(point.x, point.y) ? null : { x: Math.round(place.x), y: Math.round(place.y) };
      canvas.style.cursor = hover ? "pointer" : "grab";
      if (hover) pick(hover);
      wake();
      return;
    }
    pointers.set(event.pointerId, point);
    if (pointers.size > 1) {
      const now = spread();
      const [a, b] = [...pointers.values()];
      if (pinch && a && b) zoomTo((want.tile * now) / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch = now;
      moved = true;
      return;
    }
    if (!moved && Math.hypot(point.x - start.x, point.y - start.y) < 6) return;
    moved = true;
    showFrame = false;
    canvas.style.cursor = "grabbing";
    const gone = Math.max(1, event.timeStamp - last.time) / 1000;
    // 다이얼은 돌린 각만큼, 벽은 끈 거리만큼
    const dx = turning
      ? -(point.x - last.x) / (dialOf(width, height).radius * STEP)
      : -(point.x - last.x) / want.tile;
    const dy = turning ? 0 : -(point.y - last.y) / (want.tile * RATIO);
    want.x += dx;
    want.y += dy;
    speed.x = speed.x * 0.5 + (dx / gone) * 0.5;
    speed.y = speed.y * 0.5 + (dy / gone) * 0.5;
    last = { ...point, time: event.timeStamp };
    wake();
  });
  const release = (event: PointerEvent) => {
    if (!pointers.delete(event.pointerId)) return;
    canvas.style.cursor = "grab";
    if (event.type === "pointerup" && !moved && !pointers.size && !onDial(start.x, start.y)) {
      const place = toWall(start.x, start.y);
      const here = { x: Math.round(place.x), y: Math.round(place.y) };
      pick(here);
      const photo = photoAt(here);
      if (photo) onOpen(photo);
    }
    // 잠깐이라도 멈췄다 떼면 미끄러지지 않는다.
    if (event.timeStamp - last.time > 80 || calm) {
      speed.x = 0;
      speed.y = 0;
    }
    wake();
  };
  on("pointerup", release);
  on("pointercancel", release);
  on("pointerleave", () => {
    hover = null;
    wake();
  });
  on(
    "wheel",
    (event) => {
      event.preventDefault();
      const unit = event.deltaMode ? 30 : 1;
      hover = null;
      // 옆으로 굴리면 옆으로, 아래로 굴리면 멀어진다.
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        want.x += (event.deltaX * unit) / want.tile;
        moved = true;
        wake();
      } else
        zoomTo(want.tile * Math.exp(-event.deltaY * unit * 0.0016), event.offsetX, event.offsetY);
    },
    false,
  );

  const size = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    density = Math.min(2, window.devicePixelRatio);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    want.tile = Math.min(MAX_TILE, Math.max(smallest(), want.tile));
    draw();
  };
  const watch = new ResizeObserver(size);
  watch.observe(canvas);

  return {
    /** 늘어놓은 차례와 눈금을 바꾼다. keep을 주면 그 사진을 가운데 둔 채 바뀐다. */
    arrange(next: readonly Photo[], nextMarks: readonly Mark[], keep: Photo | null) {
      photos = next;
      marks = nextMarks;
      const index = keep ? next.findIndex(({ id }) => id === keep.id) : -1;
      if (index >= 0) {
        // 지금 보는 곳 가까이로 옮겨 놓고 거기서부터 돌아가므로 멀리 날아가지 않는다.
        const place = placeOf(index, want);
        picked = place;
        want.x = place.x;
        want.y = place.y;
        at.y = place.y;
        at.x = place.x;
      }
      hover = null;
      wake();
    },
    paint(next: typeof colors, nextFont: string) {
      colors = next;
      font = nextFont;
      draw();
    },
    /** 사진을 가운데로. tile을 주면 그 크기로 다가간다. */
    goTo(photo: Photo, tile?: number) {
      const index = photos.findIndex(({ id }) => id === photo.id);
      if (index < 0) return;
      const place = placeOf(index, want);
      picked = place;
      want.x = place.x;
      want.y = place.y;
      if (tile) want.tile = Math.min(MAX_TILE, Math.max(smallest(), tile));
      speed.x = 0;
      speed.y = 0;
      hover = null;
      moved = false;
      wake();
    },
    /** 화살표 키: 고른 사진을 한 칸 옮기고 가운데로 */
    move(dx: number, dy: number) {
      const place = { x: picked.x + dx, y: picked.y + dy };
      want.x = place.x;
      want.y = place.y;
      speed.x = 0;
      speed.y = 0;
      moved = false;
      hover = null;
      pick(place);
      wake();
      return photoAt(place);
    },
    zoom(times: number) {
      zoomTo(want.tile * times, width / 2, middle());
    },
    /** 전체가 보이는 크기와 가까이 보는 크기를 오간다. */
    overview() {
      const far = smallest();
      want.tile = want.tile > far * 1.4 ? far : Math.min(150, width / 5);
      wake();
    },
    frame(show: boolean) {
      showFrame = show;
      wake();
    },
    pause(stop: boolean) {
      paused = stop;
      if (stop) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else wake();
    },
    dispose() {
      cancelAnimationFrame(frame);
      paused = true;
      listeners.abort();
      watch.disconnect();
    },
    // 시험과 점검용: 지금 가운데와 크기
    state: () => ({ x: wrap(want.x, COLUMNS), y: wrap(want.y, ROWS), tile: want.tile }),
  };
}

export type Wall = NonNullable<ReturnType<typeof createWall>>;
