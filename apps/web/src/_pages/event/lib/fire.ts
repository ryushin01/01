/**
 * 이벤트 배경 그리기(WebGL2). 물감이 번진 종이 두 장과, 한 장이 불에 타들어 가며 다음 장이 드러나는 경계,
 * 떠오르는 불티, 하늘에서 터지는 불꽃을 그린다. 외부 그림 없이 잡음 함수로만 만든다.
 */

const QUAD = `#version 300 es
in vec2 at; out vec2 uv;
void main(){ uv = at * .5 + .5; gl_Position = vec4(at, 0., 1.); }`;

const NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 6; i++) { v += a * noise(p); p = m * p; a *= .5; } return v; }`;

const PAPER = `#version 300 es
precision highp float;
in vec2 uv; out vec4 color;
uniform vec2 size; uniform float time, burn, seedA, seedB, reveal, mark, fill;
uniform vec3 a[4]; uniform vec3 b[4];
${NOISE}
// 물감: 번진 자리마다 가장자리가 짙어지는 수채화 결
vec3 paint(vec2 p, vec3 c[4], float seed){
  vec2 q = p * 1.15 + seed * 7.3;
  vec2 w = vec2(fbm(q + time * .012), fbm(q + vec2(5.2, 1.3) - time * .01));
  float f = fbm(q + 2.6 * w);
  float g = fbm(q * 2.1 - 1.7 * w + 9.);
  vec3 r = mix(c[0], c[1], smoothstep(.36, .62, f));
  r = mix(r, c[2], smoothstep(.5, .78, f * .72 + g * .3) * .85);
  r = mix(r, c[3], smoothstep(.62, .86, g * .6 + w.x * .42) * .62);
  // 마른 물감 가장자리
  float rim = 1. - smoothstep(0., .035, abs(f - .53));
  r = mix(r, c[2], rim * .28);
  rim = 1. - smoothstep(0., .02, abs(g - .58));
  r = mix(r, c[3], rim * .1);
  // 흰 붓 자국
  r = mix(r, c[0] * 1.02, smoothstep(.56, .7, fbm(vec2(p.x * .9 + p.y * .6, p.y * 5. - p.x * 1.4) + seed)) * .5);
  // 종이 결
  return r * (.975 + .05 * noise(p * size.y * .45));
}
float ringBar(vec2 p){
  float ring = abs(length((p + vec2(.13, 0.)) * vec2(1.12, 1.)) - .165) - .043;
  vec2 q = p - vec2(.2, 0.); q.x -= q.y * .1;
  vec2 d = abs(q) - vec2(.042, .208);
  return min(ring, max(d.x, d.y));
}
void main(){
  vec2 p = (uv - .5) * vec2(size.x / size.y, 1.);
  vec3 first = paint(p, a, seedA);
  // 첫 장면은 빈 종이에서 불꽃이 터지며 물감이 퍼진다
  float spread = length(p) + (fbm(p * 3.) - .5) * .55;
  first = mix(vec3(.992, .985, .97), first, smoothstep(0., .3, reveal * 1.9 - spread));
  if (mark > .001) {
    // 가운데의 01: 유리 안에 불이 담긴 덩어리
    vec2 m = (p - vec2(0., .055)) / (.7 + .1 * mark); float narrow = min(1., size.x / size.y / .95); m /= narrow;
    float d = ringBar(m);
    vec2 e = vec2(.006, 0.);
    vec2 n = vec2(ringBar(m + e.xy) - d, ringBar(m + e.yx) - d) / e.x;
    float inside = smoothstep(.003, -.003, d);
    float heat = fbm(vec2(m.x * 7., m.y * 4.5 - time * .42) + fbm(m * 5. + time * .1) * 1.4);
    float level = smoothstep(.06, -.06, m.y + .24 - fill * .52 + (heat - .5) * .2);
    vec3 fire = mix(vec3(.5, .03, .03), vec3(.9, .16, .06), smoothstep(.25, .52, heat));
    fire = mix(fire, vec3(1., .55, .14), smoothstep(.5, .68, heat));
    fire = mix(fire, vec3(1., .9, .55), smoothstep(.66, .82, heat));
    float deep = smoothstep(0., -.04, d);
    vec3 glass = mix(first, vec3(1.), .28);
    vec3 body = mix(glass, fire * (.72 + .35 * deep), level);
    float light = max(0., dot(n, normalize(vec2(-.6, .8))));
    body += pow(light, 3.) * (1. - deep) * .75;
    body -= max(0., dot(n, normalize(vec2(.6, -.8)))) * (1. - deep) * .18;
    // 아래로 떨어지는 그림자와 둘레의 불빛
    float shade = smoothstep(.1, -.02, ringBar(m + vec2(-.012, .03)));
    first = mix(first, first * vec3(.72, .5, .45), shade * (1. - inside) * .5 * mark);
    first += vec3(1., .45, .12) * exp(-max(d, 0.) * 16.) * .2 * mark * fill;
    first = mix(first, body, inside * mark);
  }
  vec3 r = first;
  if (burn > .0001) {
    float m = length(p * vec2(.8, 1.)) * .78 + (fbm(p * 2.6 + seedB * 3.) - .5) * 1.1 + (noise(p * 42.) - .5) * .035;
    float d = burn * 1.75 - .28 - m;
    vec3 next = paint(p, b, seedB);
    // 타기 전: 누렇게 그을리다 검게
    r = mix(r, r * vec3(.78, .55, .36), smoothstep(-.2, -.02, d) * .8);
    r = mix(r, vec3(.1, .04, .025), smoothstep(-.045, -.006, d));
    // 불붙은 가장자리
    float lively = .75 + .25 * noise(p * 9. + time * 1.3);
    vec3 ember = mix(vec3(1., .86, .45), vec3(.95, .25, .05), smoothstep(0., .026, d));
    r = mix(r, ember * lively + .12, smoothstep(-.007, .003, d));
    r = mix(r, next, smoothstep(.01, .032, d));
    r += vec3(1., .42, .1) * exp(-abs(d) * 20.) * .3 * lively;
  }
  color = vec4(r, 1.);
}`;

// 불티와 불꽃: 점마다 난수로 자리와 시작 시각을 정하고, 시간만으로 움직인다.
const SPARKS = `#version 300 es
precision highp float;
uniform vec2 size; uniform float time, density, drift, amount; uniform vec4 burst[6];
out float life; out float heat; out float lean;
float h(float n){ return fract(sin(n * 127.1) * 43758.5453); }
void main(){
  float id = float(gl_VertexID); float aspect = size.x / size.y;
  vec2 p; float s;
  if (gl_VertexID < 260) {
    // 늘 떠오르는 불티
    float speed = .05 + h(id + 3.) * .1;
    float t = fract(h(id) + time * speed * .55 + drift * (.25 + h(id + 9.) * .5));
    p = vec2((h(id + 1.) * 2. - 1.) * aspect * 1.05, -1.1 + t * 2.3);
    p.x += sin(time * (.35 + h(id + 5.)) + id) * .07 + sin(p.y * 3. + id) * .06;
    float near = h(id + 7.);
    s = mix(2.2, 8., near * near * near);
    if (near > .965) s = 20.;
    life = smoothstep(0., .12, t) * smoothstep(1., .7, t) * step(h(id + 11.), amount) * (near > .965 ? .7 : .95);
    heat = h(id + 13.); lean = .5;
  } else {
    // 터지는 불꽃: 여섯 자리에 110줄씩, 줄마다 꼬리 9점
    int n0 = gl_VertexID - 260; int k = n0 / 990; vec4 f = burst[k];
    int rest = n0 - k * 990; float n = float(rest / 9); float tail = float(rest % 9);
    float key = n + float(k) * 211.;
    float since = time - f.z; float t = max(0., since - tail * .055);
    float span = 2.6 + h(key) * 1.1;
    // 바깥 꽃잎 모양 두 겹과 안쪽 한 겹
    float ring = n < 54. ? 1. : n < 86. ? .68 : .36;
    float angle = n * 2.39996 + f.z * 3.;
    float v = ring * (.9 + h(key + 2.) * .2) * f.w;
    float go = 1. - exp(-t * 1.9);
    p = f.xy + vec2(cos(angle), sin(angle)) * v * go - vec2(0., .13 * t * t * .5);
    float old = clamp(since / span, 0., 1.);
    s = mix(7.5, 3., old) * (1. - tail * .085) * (.6 + .5 * f.w);
    life = since < 0. ? 0. : smoothstep(0., .08, since) * pow(1. - old, .8) * (1. - tail * .1);
    // 끝 무렵에는 불티로 부서지며 천천히 반짝임
    life *= 1. - smoothstep(.55, 1., old) * .5 * (.5 + .5 * sin(since * 7. + key * 3.));
    heat = clamp(old * .8 + tail * .07 + (n < 54. ? .12 : 0.), 0., 1.); lean = 0.;
  }
  gl_Position = vec4(p / vec2(aspect, 1.), 0., 1.);
  gl_PointSize = life > 0. ? s * density * 2.6 : 0.;
}`;
const SPARK = `#version 300 es
precision highp float;
in float life; in float heat; in float lean; out vec4 color;
void main(){
  vec2 p = gl_PointCoord * 2. - 1.;
  float r = length(p); if (r > 1.) discard;
  float core = smoothstep(.42, .18, r), glow = pow(1. - r, 2.4);
  vec3 c = mix(vec3(1., .62, .1), vec3(.84, .11, .04), smoothstep(.05, .6, heat));
  // 불꽃의 심은 희게, 둘레는 붉게 번져 밝은 종이 위에서도 또렷함
  vec3 inner = mix(vec3(1., .96, .78), c, smoothstep(0., .4, heat));
  vec3 halo = mix(vec3(.98, .4, .06), vec3(.78, .1, .04), heat);
  float soft = glow * mix(.55, .36, lean * 2.) * life, hard = core * life;
  color = vec4(halo * soft * (1. - hard) + inner * hard, soft * (1. - hard) + hard);
}`;

export interface FireFrame {
  // 지금 장면과 다음 장면의 색(0~1 값 12개)과 씨앗
  from: Float32Array;
  to: Float32Array;
  seeds: readonly [number, number];
  burn: number;
  // 첫 장면에서 물감이 퍼진 정도, 01이 보이는 정도, 불이 차오른 정도
  reveal: number;
  mark: number;
  fill: number;
  // 불티의 양(0~1)과 스크롤로 밀린 정도
  amount: number;
  drift: number;
}

export function paletteOf(colors: readonly string[]): Float32Array {
  return Float32Array.from(
    colors.flatMap((hex) =>
      [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255),
    ),
  );
}

export function createFire(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) return null;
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

  let density = 1;
  // 불꽃 여섯: x, y, 터진 시각, 크기
  const bursts = new Float32Array(24).fill(-99);
  let turn = 0;

  const size = () => {
    // 물감은 부드러워서 화면보다 성기게 그려도 티가 나지 않는다.
    density = Math.min(1.5, window.devicePixelRatio);
    const scale = Math.min(1, 1500 / (canvas.clientWidth * density));
    density *= scale;
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * density));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * density));
  };
  const watch = new ResizeObserver(size);
  watch.observe(canvas);
  size();

  return {
    /** 불꽃 하나를 터뜨린다. x·y는 화면 가운데가 0, 위아래 끝이 ±1 */
    burst(x: number, y: number, time: number, power: number) {
      bursts.set([x, y, time, power], turn * 4);
      turn = (turn + 1) % 6;
    },
    draw(time: number, frame: FireFrame) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND);
      // biome-ignore lint/correctness/useHookAtTopLevel: 훅이 아니라 WebGL 함수다.
      gl.useProgram(paper.made);
      gl.bindVertexArray(quad);
      gl.uniform2f(paper.at("size"), canvas.width, canvas.height);
      gl.uniform1f(paper.at("time"), time);
      gl.uniform1f(paper.at("burn"), frame.burn);
      gl.uniform1f(paper.at("seedA"), frame.seeds[0]);
      gl.uniform1f(paper.at("seedB"), frame.seeds[1]);
      gl.uniform1f(paper.at("reveal"), frame.reveal);
      gl.uniform1f(paper.at("mark"), frame.mark);
      gl.uniform1f(paper.at("fill"), frame.fill);
      gl.uniform3fv(paper.at("a"), frame.from);
      gl.uniform3fv(paper.at("b"), frame.to);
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
      gl.uniform4fv(sparks.at("burst"), bursts);
      gl.drawArrays(gl.POINTS, 0, 260 + 6 * 990);
    },
    dispose() {
      watch.disconnect();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
