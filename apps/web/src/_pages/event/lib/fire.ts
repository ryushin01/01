/**
 * 이벤트 배경 그리기(WebGL2): 겹쳐 칠한 물감, 가운데에서 번지며 드러나는 다음 장면, 안에서 불꽃이 타는 아이콘과
 * 그 안으로 파고드는 확대, 조각으로 차오르는 영문, 날아다니는 작은 불꽃.
 */
import { drawWords, emblemField, FIELD } from "./emblem";

const QUAD = `#version 300 es
in vec2 at; out vec2 uv;
void main(){ uv = at * .5 + .5; gl_Position = vec4(at, 0., 1.); }`;

const NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 6; i++) { v += a * noise(p); p = m * p; a *= .5; } return v; }`;

// 불꽃 한 송이: 둥근 밑에서 세 갈래 혀가 솟아 가운데가 가장 높고 끝이 휜다. 안쪽이면 양수, p는 가운데가 0이고 위아래 ±1
const FLAME = `
float tongue(vec2 p, float foot, float tall, float wide, float lean, float sway){
  float up = (p.y - foot) / tall;
  // 끝을 벗어난 곳에 가는 줄이 남지 않게 바깥으로 친다
  if (up <= 0. || up >= 1.) return -1.;
  p.x -= lean * up * up + sin(up * 4.2 + sway) * .13 * up;
  return wide * 1.9 * sqrt(up) * pow(1. - up, .95) * (1. + .5 * (1. - up)) - abs(p.x);
}
float flame(vec2 p, float sway){
  float d = tongue(p, -1., 2., .56, .12, sway);
  d = max(d, tongue(p - vec2(-.16, 0.), -.93, 1.22, .36, -.42, sway + 1.7));
  return max(d, tongue(p - vec2(.17, 0.), -.95, .98, .34, .44, sway + 3.1));
}`;

const PAPER = `#version 300 es
precision highp float;
in vec2 uv; out vec4 color;
uniform vec2 size; uniform float time, burn, seedA, seedB, washA, washB, open;
uniform vec3 a[4]; uniform vec3 b[4];
uniform sampler2D icon; uniform sampler2D words;
// 아이콘이 보이는 정도, 안의 불꽃이 찬 정도, 크기, 영문이 찬 정도와 크기, 안의 불꽃이 흩어진 정도, 아이콘이 흐린 정도
uniform float mark, fill, zoom, ink, grow, loose, soft, onNext;
// 가운데 불꽃 한 송이의 크기, 떠다니는 큰 불꽃, 바닥의 길, 튄 물감
uniform float single, drift, drifting, path, splash;
${NOISE}
${FLAME}
// 붓 자국 하나가 덮는 정도(x)와 가장자리에 고인 물감(y). 결을 따라 길게 늘인 얼룩이다.
vec2 stroke(vec2 p, float n, float wide){
  float turn = -.75 + 1.5 * hash(vec2(n, 2.7)); float c = cos(turn), k = sin(turn);
  vec2 q = mat2(c, -k, k, c) * p * vec2(.75, 1.9) + vec2(hash(vec2(n, 9.1)), hash(vec2(n, 4.9))) * 40.;
  q += (vec2(noise(q * 1.3), noise(q * 1.3 + 7.)) - .5) * 1.1;
  float d = noise(q * 1.25) * .8 + noise(q * 3.1) * .16 + noise(q * 11.) * .035 + noise(q * 38.) * .012 - .56;
  // 한쪽은 또렷하게 마르고 한쪽은 물에 풀린다
  float blur = mix(.008, .34, smoothstep(.3, .62, noise(q * .9 + 3.))) + wide;
  return vec2(smoothstep(0., blur, d), exp(-abs(d - .004) * 70.) * step(blur, .05));
}
vec3 paint(vec2 p, vec3 c[4], float seed, float wash){
  if (wash < .01) return c[0];
  float crisp = step(.95, wash);
  vec2 q = p + vec2(time * .0015, 0.);
  vec3 r = c[0];
  for (int i = 0; i < 13; i++) {
    float n = float(i) + seed * 17.;
    vec2 s = stroke(q * mix(.55, 1.25 + .1 * float(i), crisp), n, mix(.15, 0., crisp));
    // 옅은 색부터 짙은 색까지 번갈아 얹고, 사이사이 종이 색으로 덮는다
    int k = int(mod(float(i), 5.));
    vec3 tint = k == 1 ? c[2] : k == 2 ? mix(c[0], vec3(1., 1., .94), .35 * crisp) : k == 4 ? c[3] : c[1];
    float much = k == 4 ? .5 : .66;
    r = mix(r, tint, s.x * much * (.55 + .45 * noise(q * 2.3 + n)));
    r *= 1. - s.y * .05 * crisp;
  }
  vec2 light = stroke(q * 1.1, seed * 17. + 31., mix(.2, .12, crisp));
  r = mix(r, mix(c[0], vec3(1., 1., .96), .35), light.x * .8);
  return mix(c[0], r, min(1., wash)) * (.99 + .018 * noise(p * size.y * .45));
}
// 원본 꽃잎의 색: 짙은 붉은 가장자리에서 밝은 속으로
vec3 heatColor(float h){
  vec3 c = mix(vec3(.62, .07, .08), vec3(.86, .1, .11), smoothstep(.05, .4, h));
  c = mix(c, vec3(.92, .2, .2), smoothstep(.5, .75, h));
  return mix(c, vec3(.96, .45, .42), smoothstep(.78, 1., h));
}
// 불길 한 겹: 배가 부르고 끝이 가늘게 휘는 불의 혀들이 밑에서 서로 이어진다. 안쪽이면 양수(윤곽에서 떨어진 거리)
float tongues(vec2 p, float layer){
  const float GAP = .15;
  float sum = 0.;
  float cell = floor(p.x / GAP);
  for (int k = -2; k <= 2; k++) {
    float id = cell + float(k);
    vec2 r = vec2(hash(vec2(id, layer * 3.7 + 1.)), hash(vec2(id + 9.3, layer * 5.1 + 2.)));
    float tall = mix(.17, .43, r.y) * (.9 + .1 * sin(time * (2. + r.x * 2.) + r.y * 40.));
    float t = p.y / tall;
    // 밑동은 그대로 두고 끝으로 갈수록 크게 휜다
    float bend = (sin(t * 3.6 - time * 2.1 + r.x * 6.3) * .062 + (r.x - .5) * .1) * smoothstep(0., .9, t);
    float off = abs(p.x - (id + .5 + (r.x - .5) * .5) * GAP - bend);
    float wide = t >= 1. ? tall - p.y - .002 : mix(.05, .085, r.y) * pow(1. - t, .85) * (1. + .55 * sin(clamp(t, 0., 1.) * 3.1416)) + max(0., .12 - t) * .35;
    sum += exp((wide - off) * 120.);
  }
  return log(sum) / 120.;
}
// 아이콘 안에서 타는 불: 뒤에서 앞으로 여러 겹의 불길이 밑에서부터 타올라 안을 채운다.
// 색은 원본 꽃잎의 붉은색 그대로(짙은 그늘, 붉은 몸, 물 빠진 밝은 속)이고 모양만 불꽃이다.
vec4 fireIn(vec2 m){
  vec3 c = vec3(.74, .07, .09); float cover = 0.;
  float grain = fbm(m * vec2(16., 7.) - vec2(0., time * .5));
  float rise = fill * (1. - loose);
  for (int i = 0; i < 6; i++) {
    float n = float(i);
    // 맨 뒤 겹이 가장 높이, 앞으로 올수록 낮다
    float foot = mix(-.98, .42 - n * .19, rise);
    float up = m.y - foot;
    if (up > .48) continue;
    float d = min(.09, tongues(vec2(m.x + n * .057, up), n));
    float on = smoothstep(0., .006, d);
    // 앞 불길 바로 뒤는 그늘이 져 불끝이 도드라진다
    c = mix(c, vec3(.56, .045, .065), smoothstep(-.045, 0., d) * .7 * cover);
    // 속은 위로 갈수록 가늘어지는 밝은 심
    float low = smoothstep(.3, .0, up) * smoothstep(-.16, .02, up);
    vec3 body = mix(vec3(.85, .085, .1), vec3(.91, .14, .15), grain);
    body = mix(body, vec3(.95, .31, .3), smoothstep(.016, .036, d) * (.45 + .55 * low));
    body = mix(body, vec3(.98, .55, .51), smoothstep(.04, .07, d + (grain - .5) * .02) * low * .9);
    body = mix(body, vec3(.7, .06, .08), smoothstep(-.02, .18, -up) * .8);
    c = mix(c, body, on);
    cover = max(cover, on);
  }
  c *= .93 + .14 * grain;
  return vec4(c, cover);
}
vec3 hero(vec3 base, vec2 p, vec2 at){
  float aspect = size.x / size.y;
  if (mark > .001) {
    float tall = .56 * zoom * min(1., aspect / .62);
    vec2 m = (p - vec2(-.005, .012)) / tall;
    // 텍스처 안에서 아이콘이 차지하는 크기로 바꾼다
    vec2 s = vec2(.5 + m.x * ${((FIELD.height - FIELD.pad * 2) / FIELD.width).toFixed(4)}, .5 - m.y * ${((FIELD.height - FIELD.pad * 2) / FIELD.height).toFixed(4)});
    float d = 0.; vec2 n = vec2(0.);
    if (s.x > 0. && s.x < 1. && s.y > 0. && s.y < 1.) {
      vec2 e = vec2(2.5 / ${FIELD.width}., 2.5 / ${FIELD.height}.);
      d = (texture(icon, s).r - .502) * 2.;
      n = vec2(texture(icon, s + vec2(e.x, 0.)).r - texture(icon, s - vec2(e.x, 0.)).r, texture(icon, s - vec2(0., e.y)).r - texture(icon, s + vec2(0., e.y)).r) * 8.;
    } else d = -1.;
    // 윤곽은 원본처럼 또렷하게 한 줄로 끊긴다(바깥으로 번지는 빛 없음)
    float fine = max(fwidth(d), .004);
    float inside = smoothstep(-fine - soft, fine + soft, d) * mark;
    vec4 fire = fireIn(m);
    // 유리: 윤곽에서 안쪽으로만 흰 광택이 스미고 속은 바탕이 비친다
    float rim = smoothstep(.2, .02, d);
    vec3 glass = mix(base, vec3(1.), .12 + rim * .88);
    // 불이 차면 광택은 얇은 한 줄로 남는다
    float edge = smoothstep(.2, .01, d);
    vec3 flame_ = mix(fire.rgb, vec3(1., .8, .79), edge * edge * .62);
    flame_ = mix(flame_, vec3(1.), smoothstep(.05, .015, d) * .9);
    vec3 body = mix(glass, flame_, fire.a);
    body += pow(max(0., dot(n, normalize(vec2(-.6, .8)))), 2.) * rim * .25 * (1. - fire.a);
    base = mix(base, body, inside);
  }
  if (ink > .001) {
    // 영문: 붉은 물감이 군데군데 배어 나오고 흰색으로 마른다
    float w = texture(words, (vec2(at.x, 1. - at.y) - .5) / grow + .5).a;
    vec2 far = abs(at - .5) / grow;
    w *= step(max(far.x, far.y), .5);
    float margin = ink * 1.5 - fbm(p * 3.4 + 7.) - .12;
    vec3 wet = mix(vec3(.9, .16, .1), vec3(1., .6, .46), fbm(p * 7.));
    base = mix(base, mix(wet, vec3(1.), smoothstep(.1, .42, margin)), w * smoothstep(0., .07, margin));
  }
  return base;
}
// 멀리서 번지는 옅은 큰 불꽃들
vec3 floating(vec3 base, vec2 p, vec3 tint){
  float aspect = size.x / size.y;
  for (int i = 0; i < 20; i++) {
    float n = float(i);
    vec2 r = vec2(hash(vec2(n, 12.1)), hash(vec2(n, 4.3)));
    float go = fract(r.y + time * .008 * (1. + r.x) + drift * (.05 + r.x * .07));
    vec2 at = vec2((r.x * 1.25 - .625) * aspect + sin(time * .2 + n) * .04, go * 1.7 - .85);
    float tall = .05 + .2 * pow(hash(vec2(n, 7.7)), 1.8);
    float turn = (hash(vec2(n, 2.2)) - .5) * 1.7 + sin(time * .25 + n) * .2;
    vec2 q = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * (p - at) / vec2(tall * .95, tall);
    float d = flame(q, n * 3. + time * .5);
    base = mix(base, tint * (.98 + .03 * noise(q * 3. + n)), smoothstep(0., .03, d) * .6 * drifting);
  }
  return base;
}
void main(){
  vec2 p = (uv - .5) * vec2(size.x / size.y, 1.);
  vec3 first = paint(p, a, seedA, washA);
  // 열 때: 빈 종이에서 물감이 퍼진다
  float spread = length(p) + (fbm(p * 3.) - .5) * .55;
  first = mix(vec3(.992, .985, .97), first, smoothstep(0., .3, open * 2.3 - .4 - spread));
  if (drifting > 0.) first = floating(first, p, a[3]);
  if (path > 0.) {
    // 바닥의 밝은 길: 아래에서부터 칠해진다
    float half_ = (.03 - p.y) * 1.28 + .05 + (fbm(vec2(p.y * 9., sign(p.x) * 3.)) - .5) * .09;
    float lane = smoothstep(.012, -.012, abs(p.x) - half_) * smoothstep(.03, -.02, p.y);
    lane *= smoothstep(0., .22, path * 1.3 - (p.y + .5) * 1.7 + (fbm(p * 5.) - .5) * .3);
    first = mix(first, vec3(.933, .886, .894), lane);
  }
  if (splash > 0.) {
    vec2 g = p * 42.; vec2 cell = floor(g); float pick = hash(cell);
    vec2 off = vec2(hash(cell + 3.), hash(cell + 9.)) * .7 + .15;
    float dot_ = smoothstep(.02, -.02, length(fract(g) - off) - .03 - .07 * hash(cell + 5.));
    float near = smoothstep(.85, .1, length(p * vec2(.75, 1.)));
    first = mix(first, mix(vec3(.93, .38, .2), vec3(.96, .68, .3), hash(cell + 1.)), dot_ * step(1. - .2 * near, pick) * .55 * splash);
  }
  if (onNext < .5) first = hero(first, p, uv);
  if (single > .001) {
    // 가운데 불꽃 한 송이
    vec2 q = (p - vec2(0., .0)) / (.056 * single);
    float d = flame(q, time * 2.4);
    vec3 c = heatColor(clamp(d * 1.5 - q.y * .36 + .3, 0., 1.));
    first = mix(first, c, smoothstep(0., .07, d));
  }
  vec3 r = first;
  if (burn > .0001) {
    // 물에 젖은 종이가 찢기듯 가운데에서 번진다
    float m = length(p * vec2(.72, 1.)) * 1.1 + (fbm(p * 1.9 + seedB * 3.) - .5) * .42 + (noise(p * 46.) - .5) * .022;
    float d = pow(burn, 1.25) * 1.34 - .1 - m;
    vec3 next = paint(p, b, seedB, washB);
    if (onNext > .5) next = hero(next, p, uv);
    r = mix(r, mix(r, b[0], .5), smoothstep(-.09, 0., d));
    r = mix(r, next, smoothstep(0., .012, d));
    // 물감이 고인 가장자리
    r = mix(r, mix(next, b[2], .6) * .97, exp(-abs(d - .006) * 90.) * .6);
  }
  color = vec4(r, 1.);
}`;

// 날아다니는 불꽃: 앞 220송이는 늘 떠다니고, 뒤 130송이는 가운데에서 터져 사방으로 흩어진다
const FLYING = 220;
const BURSTING = 130;
const SPARKS = `#version 300 es
precision highp float;
uniform vec2 size; uniform float time, density, drift, amount, burst;
out float life; out vec2 spin; out float sway; out float tone;
float h(float n){ return fract(sin(n * 127.1) * 43758.5453); }
void main(){
  float id = float(gl_VertexID); float aspect = size.x / size.y;
  vec2 p; float s; float turn;
  if (gl_VertexID < ${FLYING}) {
    // 굴리는 만큼 카메라가 앞으로 나아가듯 밖으로 흘러간다
    float t = fract(h(id) + time * (.01 + h(id + 3.) * .014) + drift * .16 * (.6 + h(id + 9.)));
    float angle = h(id + 1.) * 6.2832;
    float far = mix(.06, 1.5, t * t);
    p = vec2(cos(angle) * aspect, sin(angle)) * far * (.55 + .45 * h(id + 2.));
    p += vec2(sin(time * .5 + id), cos(time * .37 + id * 2.)) * .025;
    s = mix(1.6, 15., t * t) * (.5 + h(id + 7.) * .9);
    if (h(id + 21.) > .975) s *= 2.6;
    life = smoothstep(0., .1, t) * smoothstep(1., .9, t) * step(h(id + 11.), amount);
    turn = (h(id + 5.) - .5) * 2.4 + sin(time * (.5 + h(id + 6.)) + id) * .6;
  } else {
    float key = id * 1.7;
    float angle = h(key) * 6.2832; float reach = pow(h(key + 1.), .6);
    float go = 1. - exp(-burst * (1.2 + h(key + 4.) * 1.6));
    p = vec2(cos(angle) * aspect * .8, sin(angle)) * reach * go * 1.35;
    p.y -= burst * burst * .05;
    s = mix(3., 13., h(key + 2.) * h(key + 2.)) * (.6 + go * .7);
    life = smoothstep(0., .06, burst) * smoothstep(2.3, 1.2, burst + h(key + 3.) * .5);
    turn = angle - 1.5708 + sin(time * 1.3 + key) * .5;
  }
  spin = vec2(cos(turn), sin(turn)); sway = time * 3. + id; tone = h(id + 13.);
  gl_Position = vec4(p / vec2(aspect, 1.), 0., 1.);
  gl_PointSize = life > 0. ? s * density * 2. : 0.;
}`;
const SPARK = `#version 300 es
precision highp float;
in float life; in vec2 spin; in float sway; in float tone; out vec4 color;
${FLAME}
void main(){
  vec2 p = (gl_PointCoord * 2. - 1.) * vec2(1., -1.) * 1.25;
  p = mat2(spin.x, -spin.y, spin.y, spin.x) * p;
  float d = flame(p, sway);
  float on = smoothstep(0., .14, d) * life;
  if (on < .01) discard;
  float core = clamp(d * 1.6 - p.y * .36 + .12 + tone * .2, 0., 1.);
  vec3 c = mix(vec3(.7, .07, .08), vec3(.87, .11, .12), smoothstep(.05, .5, core));
  c = mix(c, vec3(.94, .3, .29), smoothstep(.62, .95, core));
  color = vec4(c * on, on);
}`;

export interface FireFrame {
  // 지금 장면과 다음 장면의 색(0~1 값 12개), 씨앗, 번짐의 세기
  from: Float32Array;
  to: Float32Array;
  seeds: readonly [number, number];
  wash: readonly [number, number];
  burn: number;
  open: number;
  mark: number;
  fill: number;
  zoom: number;
  ink: number;
  // 영문의 크기, 안의 불꽃이 흩어진 정도, 아이콘이 흐린 정도
  grow: number;
  loose: number;
  soft: number;
  // 아이콘과 영문을 다음 장면 쪽에 그린다(끝에서 처음으로 이어질 때)
  onNext: boolean;
  single: number;
  drifting: number;
  path: number;
  splash: number;
  amount: number;
  drift: number;
  burst: number;
}
// 숫자 하나로 넘기는 값
const PLAIN = [
  "burn",
  "open",
  "mark",
  "fill",
  "zoom",
  "ink",
  "grow",
  "loose",
  "soft",
  "single",
  "drifting",
  "drift",
  "path",
  "splash",
] as const;

export function paletteOf(colors: readonly string[]): Float32Array {
  return Float32Array.from(
    colors.flatMap((hex) =>
      [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255),
    ),
  );
}

export function createFire(
  canvas: HTMLCanvasElement,
  words: readonly [string, string],
  family: string,
  // 처음부터 얼마나 성기게 그릴지(1이면 그대로)
  coarseness = 1,
) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  const field = emblemField();
  if (!gl || !field) return null;
  const program = (vertex: string, fragment: string) => {
    const made = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(made, shader);
    }
    gl.linkProgram(made);
    if (!gl.getProgramParameter(made, gl.LINK_STATUS)) {
      console.warn(
        "[event] 불꽃을 그릴 수 없어 그림 없는 배경으로 둡니다.",
        gl.getProgramInfoLog(made),
      );
      return null;
    }
    const places = new Map<string, WebGLUniformLocation | null>();
    const at = (name: string) => {
      if (!places.has(name)) places.set(name, gl.getUniformLocation(made, name));
      return places.get(name) ?? null;
    };
    return { made, at };
  };
  const paper = program(QUAD, PAPER);
  const sparks = program(SPARKS, SPARK);
  if (!paper || !sparks) return null;
  const quad = gl.createVertexArray();
  gl.bindVertexArray(quad);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(paper.made, "at");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const none = gl.createVertexArray();

  const texture = (unit: number) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [name, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ] as const)
      gl.texParameteri(gl.TEXTURE_2D, name, value);
  };
  texture(0);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R8,
    FIELD.width,
    FIELD.height,
    0,
    gl.RED,
    gl.UNSIGNED_BYTE,
    field,
  );
  texture(1);
  const sheet = document.createElement("canvas");

  let density = 1;
  let coarse = coarseness;
  const size = () => {
    // 물감은 부드러워서 화면보다 성기게 그려도 티가 나지 않는다.
    density = Math.min(1.5, window.devicePixelRatio);
    density *= Math.min(1, 1500 / (canvas.clientWidth * density));
    density *= coarse;
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * density));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * density));
    sheet.width = canvas.width;
    sheet.height = canvas.height;
    drawWords(sheet, words, family);
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
  };
  // 크기가 그대로면 건드리지 않는다. 캔버스는 크기를 다시 넣기만 해도 지워진다.
  let shape = "";
  const watch = new ResizeObserver(() => {
    const now = `${canvas.clientWidth}x${canvas.clientHeight}`;
    if (now === shape) return;
    shape = now;
    size();
  });
  shape = `${canvas.clientWidth}x${canvas.clientHeight}`;
  watch.observe(canvas);
  size();

  return {
    /** 글꼴을 늦게 받았을 때 영문을 다시 쓴다. */
    rewrite: size,
    /** 느린 기기에서는 더 성기게 그린다(두 번까지). */
    ease() {
      if (coarse < 0.6) return;
      coarse *= 0.75;
      size();
    },
    draw(time: number, frame: FireFrame) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND);
      // biome-ignore lint/correctness/useHookAtTopLevel: 훅이 아니라 WebGL 함수다.
      gl.useProgram(paper.made);
      gl.bindVertexArray(quad);
      gl.uniform2f(paper.at("size"), canvas.width, canvas.height);
      gl.uniform1f(paper.at("time"), time);
      for (const name of PLAIN) gl.uniform1f(paper.at(name), frame[name]);
      gl.uniform1f(paper.at("onNext"), frame.onNext ? 1 : 0);
      gl.uniform1f(paper.at("seedA"), frame.seeds[0]);
      gl.uniform1f(paper.at("seedB"), frame.seeds[1]);
      gl.uniform1f(paper.at("washA"), frame.wash[0]);
      gl.uniform1f(paper.at("washB"), frame.wash[1]);
      gl.uniform3fv(paper.at("a"), frame.from);
      gl.uniform3fv(paper.at("b"), frame.to);
      gl.uniform1i(paper.at("icon"), 0);
      gl.uniform1i(paper.at("words"), 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      // biome-ignore lint/correctness/useHookAtTopLevel: 훅이 아니라 WebGL 함수다.
      gl.useProgram(sparks.made);
      gl.bindVertexArray(none);
      gl.uniform2f(sparks.at("size"), canvas.width, canvas.height);
      gl.uniform1f(sparks.at("time"), time);
      gl.uniform1f(sparks.at("density"), density);
      gl.uniform1f(sparks.at("drift"), frame.drift);
      gl.uniform1f(sparks.at("amount"), frame.amount);
      gl.uniform1f(sparks.at("burst"), frame.burst);
      gl.drawArrays(gl.POINTS, 0, FLYING + BURSTING);
    },
    dispose() {
      watch.disconnect();
      // 연결을 끊으면 같은 캔버스를 다시 쓸 수 없다(개발 모드는 효과를 두 번 건다). 만든 것만 지운다.
      gl.deleteProgram(paper.made);
      gl.deleteProgram(sparks.made);
    },
  };
}
