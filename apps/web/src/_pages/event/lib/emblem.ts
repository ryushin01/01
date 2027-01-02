/**
 * 가운데 불꽃 아이콘과 휜 영문을 셰이더가 읽을 그림(텍스처 재료)으로 바꾼다.
 * 아이콘의 윤곽은 원본 사이트의 것을 허락받아 그대로 쓴다.
 */
export const EMBLEM = { width: 27, height: 36.2 } as const;
const EMBLEM_PATHS = [
  "M9.95444 24.8731C9.95444 24.8731 7.05029 24.7086 4.64232 22.08C2.4192 19.6499 2.43379 16.5469 2.43379 16.5469C2.43379 16.5469 1.31494 17.4134 0.614438 18.8511C-0.163895 20.4534 -0.416854 22.84 1.15441 24.8877C3.06619 27.3807 5.96062 27.4098 7.73133 26.6497C9.14206 26.0446 9.94958 24.8731 9.94958 24.8731",
  "M25.8973 18.8019C25.4109 16.8849 24.5304 15.1325 23.144 13.8303C24.5693 19.3005 20.1279 20.8544 17.9097 21.9242C16.5768 20.1815 14.7039 19.3199 13.1862 17.795C11.61 16.2072 10.2917 13.7529 11.7657 11.6423C12.5538 10.5143 13.804 9.84146 15.0152 9.23151C16.2898 8.58768 17.394 8.64093 18.0702 7.64371C18.7853 6.58357 18.1383 5.3201 17.4329 4.41002C16.7178 3.4951 15.9346 2.63827 15.0931 1.83953C14.3682 1.15212 13.585 0.50829 12.7337 0C12.7337 0 12.9818 0.474404 13.0354 0.914922C13.1375 1.78628 12.6656 2.59954 12.1111 3.22885C10.0096 5.60087 6.96921 7.69696 6.16655 10.9258C5.6655 12.9493 6.42924 14.8905 7.75727 16.425C9.41123 18.3372 11.717 19.5232 13.2689 21.5467C14.1202 22.6601 14.6212 24.0155 14.5482 25.4242C14.2369 31.7318 6.69679 32.1239 2.92188 29.9649C3.41806 30.6378 3.96776 31.2429 4.57097 31.7657C14.1591 40.0823 29.2636 32.1142 25.8973 18.8019Z",
];

/** 칸마다 가장 가까운 0까지의 거리 제곱(한 줄). Felzenszwalb의 포물선 아래 껍질 방식 */
function spread(line: Float64Array): Float64Array {
  const count = line.length;
  const result = new Float64Array(count);
  const roots = new Int32Array(count);
  const edges = new Float64Array(count + 1);
  const at = (index: number) => line[index] ?? 0;
  let top = 0;
  edges[0] = -Infinity;
  edges[1] = Infinity;
  for (let q = 1; q < count; q++) {
    let meet = 0;
    for (;;) {
      const root = roots[top] ?? 0;
      meet = (at(q) + q * q - at(root) - root * root) / (2 * (q - root));
      if (meet > (edges[top] ?? -Infinity) || top === 0) break;
      top -= 1;
    }
    top += 1;
    roots[top] = q;
    edges[top] = meet;
    edges[top + 1] = Infinity;
  }
  let now = 0;
  for (let q = 0; q < count; q++) {
    while ((edges[now + 1] ?? Infinity) < q) now += 1;
    const root = roots[now] ?? 0;
    result[q] = (q - root) ** 2 + at(root);
  }
  return result;
}

/** 안팎 가운데 한쪽까지의 거리(px) */
function distances(inside: (index: number) => boolean, width: number, height: number) {
  const field = new Float64Array(width * height);
  for (let i = 0; i < field.length; i++) field[i] = inside(i) ? 0 : 1e9;
  for (let x = 0; x < width; x++) {
    const column = new Float64Array(height);
    for (let y = 0; y < height; y++) column[y] = field[y * width + x] ?? 0;
    for (const [y, value] of spread(column).entries()) field[y * width + x] = value;
  }
  for (let y = 0; y < height; y++)
    field.set(spread(field.slice(y * width, (y + 1) * width)), y * width);
  return field.map(Math.sqrt);
}

// 텍스처 크기와, 윤곽에서 몇 px까지의 거리를 담는지
// 확대해도 윤곽이 매끈하게 넉넉히 크게 만든다
export const FIELD = { width: 600, height: 760, reach: 88, pad: 44 } as const;

/** 아이콘의 거리 그림. 128이 윤곽이고 안쪽일수록 크다. */
export function emblemField(): Uint8Array | null {
  const { width, height, pad, reach } = FIELD;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!pen) return null;
  const scale = Math.min((width - pad * 2) / EMBLEM.width, (height - pad * 2) / EMBLEM.height);
  pen.translate((width - EMBLEM.width * scale) / 2, (height - EMBLEM.height * scale) / 2);
  pen.scale(scale, scale);
  for (const path of EMBLEM_PATHS) pen.fill(new Path2D(path));
  const { data } = pen.getImageData(0, 0, width, height);
  const cover = (index: number) => (data[index * 4 + 3] ?? 0) / 255;
  const filled = (index: number) => cover(index) > 0.5;
  const out = distances(filled, width, height);
  const inner = distances((index) => !filled(index), width, height);
  return Uint8Array.from(out, (value, index) => {
    // 윤곽에 걸친 칸은 덮인 넓이로 칸 안의 자리까지 재서 계단이 지지 않게 한다.
    const part = cover(index);
    const whole = (inner[index] ?? 0) - value;
    const distance = part > 0 && part < 1 ? part - 0.5 : whole - Math.sign(whole) * 0.5;
    return Math.round(Math.min(255, Math.max(0, 128 + (distance / reach) * 127)));
  });
}

/**
 * 위아래로 휜 큰 영문을 캔버스에 쓴다. 가로 63%, 위 글은 가운데가 솟고 아래 글은 가운데가 처진다(원본과 같은 자리).
 */
export function drawWords(
  canvas: HTMLCanvasElement,
  words: readonly [string, string],
  family: string,
): void {
  const pen = canvas.getContext("2d");
  if (!pen) return;
  const { width, height } = canvas;
  pen.clearRect(0, 0, width, height);
  pen.fillStyle = "#fff";
  pen.textAlign = "center";
  pen.textBaseline = "alphabetic";
  // 세로로 긴 화면에서는 폭에 맞춰 줄인다.
  const span = Math.min(width * (width < height ? 0.9 : 0.64), height * 1.06);
  const size = span * 0.235;
  pen.font = `600 ${size}px ${family}`;
  for (const [row, word] of words.entries()) {
    const letters = [...word];
    const natural = pen.measureText(word).width;
    const squeeze = span / natural;
    const sag = span * 0.066 * (row === 0 ? 1 : -1);
    // 가운데에서 가장 솟는 원호. 반지름은 현의 길이와 솟은 높이로 정해진다.
    const radius = (span * span) / 8 / Math.abs(sag) + Math.abs(sag) / 2;
    const middle = height / 2 + span * (row === 0 ? -0.25 : 0.345);
    let walked = 0;
    for (const letter of letters) {
      const own = pen.measureText(letter).width * squeeze;
      const angle = ((walked + own / 2 - span / 2) / radius) * (row === 0 ? 1 : -1);
      const x =
        width / 2 + Math.sin(Math.abs(angle)) * radius * Math.sign(walked + own / 2 - span / 2);
      const lift = (1 - Math.cos(angle)) * radius * (row === 0 ? 1 : -1);
      pen.save();
      pen.translate(x, middle + lift + (row === 0 ? 0 : size * 0.35));
      pen.rotate(angle);
      pen.scale(squeeze, 1);
      pen.fillText(letter, 0, 0);
      pen.restore();
      walked += own;
    }
  }
}
