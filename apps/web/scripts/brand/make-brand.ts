/**
 * 브랜드 파일 만들기: bun run brand
 *
 * logo-original.jpg(흰 바탕 + 그림자)에서 빨간 부분만 골라 벡터(SVG)로 따낸 뒤,
 * 그 SVG로 화면 로고·파비콘·홈 화면 아이콘·OG 이미지를 만든다.
 * - 붉은 정도(r - max(g, b))를 투명도로 써서 흰 바탕·회색 그림자를 걷어낸다.
 * - 마칭 스퀘어로 윤곽선을 따고(화소 사이 보간), RDP로 점을 줄인다.
 * - 어두운 접힌 면(빨강이 짙은 곳)은 위에 한 겹 더 얹는다.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const root = path.resolve(import.meta.dir, "../..");
const source = path.join(import.meta.dir, "logo-original.jpg");

// 좌표 [x, y]
type Point = [number, number];

// ── 1. 원본 화소 읽기(브라우저 캔버스로 JPEG 해독) ─────────────────────
const browser = await chromium.launch();
const page = await browser.newPage();
const pixels = await page.evaluate(
  async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("캔버스 없음");
    context.drawImage(image, 0, 0);
    return {
      width: image.width,
      height: image.height,
      data: Array.from(context.getImageData(0, 0, image.width, image.height).data),
    };
  },
  `data:image/jpeg;base64,${readFileSync(source).toString("base64")}`,
);

const { width, height, data } = pixels;

/** 붉은 정도 0~1(흰 바탕·회색 그림자는 0) */
function redness(x: number, y: number): number {
  if (x < 0 || y < 0 || x >= width || y >= height) return 0;
  const index = (y * width + x) * 4;
  const r = data[index] ?? 255;
  const g = data[index + 1] ?? 255;
  const b = data[index + 2] ?? 255;
  return Math.min(1, Math.max(0, (r - Math.max(g, b)) / 170));
}

/** 짙은 정도 0~1: 빨간 영역 안에서 r이 낮을수록(접힌 면·그늘) 1 */
function darkness(x: number, y: number): number {
  if (redness(x, y) < 0.9) return 0;
  const r = data[(y * width + x) * 4] ?? 255;
  return Math.min(1, Math.max(0, (222 - r) / 22));
}

/** 상자 흐림으로 JPEG 잡티를 고른다(반지름 r 화소). */
function blurred(
  field: (x: number, y: number) => number,
  radius: number,
): (x: number, y: number) => number {
  const cache = new Float32Array(width * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let sum = 0;
      let count = 0;
      for (let dy = -radius; dy <= radius; dy += 1) {
        for (let dx = -radius; dx <= radius; dx += 1) {
          sum += field(x + dx, y + dy);
          count += 1;
        }
      }
      cache[y * width + x] = sum / count;
    }
  }
  return (x, y) => (x < 0 || y < 0 || x >= width || y >= height ? 0 : (cache[y * width + x] ?? 0));
}

// ── 2. 마칭 스퀘어 ───────────────────────────────────────────────
/**
 * 마칭 스퀘어: 화소 격자를 2×2 칸씩 보며 경계(문턱값을 넘는 곳과 아닌 곳 사이)를 선분으로 잇고, 선분을 이어 닫힌 윤곽으로 만든다.
 */
function contours(field: (x: number, y: number) => number, threshold: number): Point[][] {
  const value = (x: number, y: number) => field(x, y);
  const segments: Array<[Point, Point]> = [];
  const lerp = (a: number, b: number) => (threshold - a) / (b - a);
  for (let y = -1; y < height; y += 1) {
    for (let x = -1; x < width; x += 1) {
      const tl = value(x, y);
      const tr = value(x + 1, y);
      const br = value(x + 1, y + 1);
      const bl = value(x, y + 1);
      const code =
        (tl >= threshold ? 8 : 0) |
        (tr >= threshold ? 4 : 0) |
        (br >= threshold ? 2 : 0) |
        (bl >= threshold ? 1 : 0);
      if (code === 0 || code === 15) continue;
      const top: Point = [x + lerp(tl, tr), y];
      const right: Point = [x + 1, y + lerp(tr, br)];
      const bottom: Point = [x + lerp(bl, br), y + 1];
      const left: Point = [x, y + lerp(tl, bl)];
      const table: Record<number, Array<[Point, Point]>> = {
        1: [[left, bottom]],
        2: [[bottom, right]],
        3: [[left, right]],
        4: [[top, right]],
        5: [
          [left, top],
          [bottom, right],
        ],
        6: [[top, bottom]],
        7: [[left, top]],
        8: [[left, top]],
        9: [[top, bottom]],
        10: [
          [left, bottom],
          [top, right],
        ],
        11: [[top, right]],
        12: [[left, right]],
        13: [[bottom, right]],
        14: [[left, bottom]],
      };
      for (const segment of table[code] ?? []) segments.push(segment);
    }
  }
  // 끝점이 같은 선분을 이어 닫힌 고리로 만든다.
  const key = ([x, y]: Point) => `${x.toFixed(4)},${y.toFixed(4)}`;
  const byStart = new Map<string, number[]>();
  segments.forEach(([a, b], index) => {
    for (const point of [a, b]) {
      const list = byStart.get(key(point)) ?? [];
      list.push(index);
      byStart.set(key(point), list);
    }
  });
  const used = new Set<number>();
  const loops: Point[][] = [];
  for (let start = 0; start < segments.length; start += 1) {
    if (used.has(start)) continue;
    const first = segments[start];
    if (!first) continue;
    used.add(start);
    const loop: Point[] = [first[0], first[1]];
    let cursor = first[1];
    for (;;) {
      const next = (byStart.get(key(cursor)) ?? []).find((index) => !used.has(index));
      if (next === undefined) break;
      used.add(next);
      const segment = segments[next];
      if (!segment) break;
      cursor = key(segment[0]) === key(cursor) ? segment[1] : segment[0];
      loop.push(cursor);
    }
    if (loop.length > 8) loops.push(loop);
  }
  return loops;
}

// ── 3. 점 줄이기(Ramer–Douglas–Peucker) ─────────────────────────────
/**
 * 점 줄이기(Ramer–Douglas–Peucker): 직선에서 epsilon보다 덜 벗어난 점을 빼 윤곽을 단순하게 한다.
 */
function simplify(points: Point[], epsilon: number): Point[] {
  if (points.length < 3) return points;
  const [ax, ay] = points[0] ?? [0, 0];
  const [bx, by] = points[points.length - 1] ?? [0, 0];
  let farthest = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i += 1) {
    const [px, py] = points[i] ?? [0, 0];
    const length = Math.hypot(bx - ax, by - ay) || 1;
    const distance = Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / length;
    if (distance > farthest) {
      farthest = distance;
      index = i;
    }
  }
  if (farthest <= epsilon) return [points[0] ?? [0, 0], points[points.length - 1] ?? [0, 0]];
  return [
    ...simplify(points.slice(0, index + 1), epsilon).slice(0, -1),
    ...simplify(points.slice(index), epsilon),
  ];
}

/** 닫힌 고리: 첫 점에서 가장 먼 점으로 나눠 두 반쪽을 줄인다(시작·끝이 같아 RDP가 무너지지 않게). */
function simplifyLoop(loop: Point[], epsilon: number): Point[] {
  const [sx, sy] = loop[0] ?? [0, 0];
  let far = 0;
  let farIndex = 0;
  loop.forEach(([x, y], index) => {
    const distance = Math.hypot(x - sx, y - sy);
    if (distance > far) {
      far = distance;
      farIndex = index;
    }
  });
  const first = simplify(loop.slice(0, farIndex + 1), epsilon);
  const second = simplify([...loop.slice(farIndex), loop[0] ?? [0, 0]], epsilon);
  return [...first.slice(0, -1), ...second.slice(0, -1)];
}

/**
 * 윤곽들을 SVG path 글자로 바꾼다. 너무 작은 조각(minArea 미만)은 잡티로 보고 버린다.
 */
function toPath(loops: Point[][], minArea: number, epsilon = 0.3): string {
  const area = (loop: Point[]) =>
    Math.abs(
      loop.reduce((sum, [x, y], i) => {
        const [nx, ny] = loop[(i + 1) % loop.length] ?? [0, 0];
        return sum + x * ny - nx * y;
      }, 0),
    ) / 2;
  return loops
    .filter((loop) => area(loop) >= minArea)
    .map((loop) => simplifyLoop(loop, epsilon))
    .map((loop) => `M${loop.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}Z`)
    .join("");
}

const shape = toPath(contours(blurred(redness, 1), 0.5), 40);
const fold = toPath(contours(blurred(darkness, 4), 0.55), 150, 1.2);

// 그림 영역(빨간 부분)의 경계 상자
let minX = width;
let minY = height;
let maxX = 0;
let maxY = 0;
for (let y = 0; y < height; y += 1) {
  for (let x = 0; x < width; x += 1) {
    if (redness(x, y) > 0.5) {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
}
const size = Math.max(maxX - minX, maxY - minY) + 2;
const cx = (minX + maxX + 1) / 2;
const cy = (minY + maxY + 1) / 2;
const viewBox = `${(cx - size / 2).toFixed(2)} ${(cy - size / 2).toFixed(2)} ${size.toFixed(2)} ${size.toFixed(2)}`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img" aria-label="01">
  <defs>
    <linearGradient id="g" x1="0.85" y1="0.05" x2="0.15" y2="0.95">
      <stop offset="0" stop-color="#ff2a3b"/>
      <stop offset="0.55" stop-color="#ef1d2b"/>
      <stop offset="1" stop-color="#c70c19"/>
    </linearGradient>
  </defs>
  <path fill="url(#g)" fill-rule="evenodd" d="${shape}"/>
  <path fill="#b30a16" fill-opacity="0.55" fill-rule="evenodd" d="${fold}"/>
</svg>
`;

const brandDir = path.join(root, "public/brand");
mkdirSync(brandDir, { recursive: true });
writeFileSync(path.join(brandDir, "logo.svg"), svg);
console.log(`public/brand/logo.svg (${(svg.length / 1024).toFixed(1)} KB)`);

// ── 4. SVG로 PNG 만들기 ─────────────────────────────────────────
const svgData = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

/**
 * SVG를 정해진 크기의 PNG로 그린다(바탕색·여백 지정).
 */
async function renderPng(
  pixelSize: number,
  padding: number,
  background: string | null,
): Promise<Buffer> {
  await page.setViewportSize({ width: pixelSize, height: pixelSize });
  await page.setContent(
    `<html><body style="margin:0;width:${pixelSize}px;height:${pixelSize}px;display:grid;place-items:center;background:${background ?? "transparent"}">
      <img src="${svgData}" style="width:${pixelSize - padding * 2}px;height:${pixelSize - padding * 2}px">
    </body></html>`,
  );
  await page.waitForLoadState("load");
  return page.screenshot({ omitBackground: background === null, type: "png" });
}

/** PNG 여러 장을 그대로 담은 ICO(Vista 이후 형식) */
function toIco(images: Array<{ size: number; png: Buffer }>): Buffer {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, png }, index) => {
    const entry = 6 + index * 16;
    header.writeUInt8(size >= 256 ? 0 : size, entry);
    header.writeUInt8(size >= 256 ? 0 : size, entry + 1);
    header.writeUInt8(0, entry + 2);
    header.writeUInt8(0, entry + 3);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...images.map((image) => image.png)]);
}

const appDir = path.join(root, "src/app");
writeFileSync(path.join(brandDir, "logo-512.png"), await renderPng(512, 0, null));
// 파비콘은 작은 크기에서 원이 또렷하도록 여백을 거의 두지 않는다.
const icoImages = [];
for (const icoSize of [16, 32, 48])
  icoImages.push({ size: icoSize, png: await renderPng(icoSize, icoSize >= 48 ? 2 : 0, null) });
writeFileSync(path.join(appDir, "favicon.ico"), toIco(icoImages));
writeFileSync(path.join(appDir, "icon.png"), await renderPng(512, 24, null));
// 홈 화면 아이콘은 iOS가 투명을 검게 칠하므로 흰 바탕에 여백을 둔다.
writeFileSync(path.join(appDir, "apple-icon.png"), await renderPng(180, 22, "#ffffff"));
console.log("src/app/favicon.ico(16·32·48), icon.png(512), apple-icon.png(180)");

// ── 5. OG·트위터 이미지(1200×630) ───────────────────────────────
const font = (file: string) =>
  readFileSync(path.join(root, "src/shared/ui/font-files", file)).toString("base64");
await page.setViewportSize({ width: 1200, height: 630 });
await page.setContent(`<html><head><style>
  @font-face { font-family: Chakra; src: url(data:font/woff2;base64,${font("ChakraPetch-latin-400.woff2")}) format("woff2"); font-weight: 400; }
  @font-face { font-family: Chakra; src: url(data:font/woff2;base64,${font("ChakraPetch-latin-700.woff2")}) format("woff2"); font-weight: 700 900; }
  @font-face { font-family: Goorm; src: url(data:font/woff2;base64,${font("GoormSans-Bold.woff2")}) format("woff2"); font-weight: 700; }
  @font-face { font-family: Goorm; src: url(data:font/woff2;base64,${font("GoormSans-Regular.woff2")}) format("woff2"); font-weight: 400; }
  body { margin: 0; width: 1200px; height: 630px; overflow: hidden; font-family: Chakra, Goorm, sans-serif; color: #f2ece2;
    background: radial-gradient(ellipse at 78% 50%, rgba(224,105,42,0.35), transparent 55%), radial-gradient(ellipse at 15% 0%, rgba(90,100,170,0.25), transparent 50%), #050508; }
  .frame { position: absolute; inset: 40px; }
  .c { position: absolute; width: 26px; height: 26px; border-color: rgba(242,236,226,0.85); border-style: solid; border-width: 0; }
  .planet { position: absolute; right: -120px; top: 60px; width: 560px; height: 560px; border-radius: 50%;
    background: radial-gradient(circle at 32% 30%, #f0a46a, #b8521f 45%, #3b1407 75%); box-shadow: 0 0 120px rgba(255,138,74,0.35), inset -60px -40px 120px rgba(0,0,0,0.7); }
  .orbit { position: absolute; right: -170px; top: 230px; width: 660px; height: 230px; border: 1.5px solid rgba(242,236,226,0.45); border-radius: 50%; transform: rotate(-12deg); }
  .stars { position: absolute; inset: 0; background-image: radial-gradient(1px 1px at 20% 30%, #fff8, transparent), radial-gradient(1px 1px at 40% 80%, #fff6, transparent), radial-gradient(1px 1px at 60% 15%, #fff7, transparent), radial-gradient(1.5px 1.5px at 8% 70%, #fff6, transparent), radial-gradient(1px 1px at 52% 55%, #fff5, transparent); }
  .content { position: absolute; left: 96px; top: 120px; width: 620px; }
  .live { color: #ff9a5c; letter-spacing: 0.24em; font-weight: 700; font-size: 20px; display: flex; align-items: center; gap: 12px; }
  .dot { width: 10px; height: 10px; border-radius: 50%; background: #ff7a3a; }
  .logo { display: flex; align-items: center; gap: 28px; margin-top: 28px; }
  .logo img { width: 150px; height: 150px; filter: drop-shadow(0 6px 24px rgba(255,42,59,0.35)); }
  h1 { margin: 0; font-size: 92px; font-weight: 800; letter-spacing: 0.06em; line-height: 1; }
  .ko { font-family: Goorm, sans-serif; font-weight: 700; font-size: 34px; color: #d9d1c4; margin-top: 10px; letter-spacing: 0.02em; }
  p { font-family: Goorm, Chakra, sans-serif; font-size: 30px; color: #e4dccd; margin: 36px 0 0; line-height: 1.4; }
  .url { position: absolute; left: 96px; bottom: 78px; font-size: 20px; letter-spacing: 0.16em; color: #b8ad9b; }
</style></head><body>
  <div class="stars"></div><div class="planet"></div><div class="orbit"></div>
  <div class="frame">
    <div class="c" style="top:0;left:0;border-top-width:3px;border-left-width:3px"></div>
    <div class="c" style="top:0;right:0;border-top-width:3px;border-right-width:3px"></div>
    <div class="c" style="bottom:0;left:0;border-bottom-width:3px;border-left-width:3px"></div>
    <div class="c" style="bottom:0;right:0;border-bottom-width:3px;border-right-width:3px"></div>
  </div>
  <div class="content">
    <div class="live"><span class="dot"></span>LIVE FROM PLANET 01</div>
    <div class="logo"><img src="${svgData}" alt=""><div><h1>01</h1><div class="ko">제로원</div></div></div>
    <p>궤도 위의 테일러링 · 아이웨어 · 주얼리<br>선글라스부터 슈트, 반지까지 한 궤도에서.</p>
  </div>
  <div class="url">01-SHOP-RYUSHIN01.PAGES.DEV</div>
</body></html>`);
await page.waitForLoadState("load");
await page.evaluate(() => document.fonts.ready);
const og = await page.screenshot({ type: "png" });
writeFileSync(path.join(appDir, "opengraph-image.png"), og);
writeFileSync(path.join(appDir, "twitter-image.png"), og);
const alt = "01 제로원 로고와 '궤도 위의 테일러링 · 아이웨어 · 주얼리' 소개, 오른쪽에 주황 행성";
writeFileSync(path.join(appDir, "opengraph-image.alt.txt"), alt);
writeFileSync(path.join(appDir, "twitter-image.alt.txt"), alt);
console.log("src/app/opengraph-image.png, twitter-image.png(1200×630)");

await browser.close();
