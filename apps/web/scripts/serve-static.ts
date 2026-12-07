/**
 * 정적 데모(out/)를 Cloudflare Pages처럼 띄운다(E2E·Lighthouse·로컬 미리 보기, bun run preview --port 3000).
 * - 확장자 없는 주소 → <경로>.html 또는 <경로>/index.html
 * - out/_redirects의 200 규칙(주소 다시 쓰기), out/_headers의 /* 헤더(보안 헤더)
 * - 없는 주소 → 가까운 404.html(영어판은 /en/404.html)을 404로
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve, sep } from "node:path";

const ROOT = resolve(import.meta.dir, "../out");
// `--port 3917`처럼 준 포트, 없으면 PORT 환경 변수, 그것도 없으면 3000
const portArg = process.argv[process.argv.indexOf("--port") + 1];
const PORT = Number(process.argv.includes("--port") ? portArg : (process.env.PORT ?? 3000));

if (!existsSync(resolve(ROOT, "index.html"))) {
  console.error("out/index.html이 없습니다. 먼저 bun run build(데모 모드)로 정적 데모를 만드세요.");
  process.exit(1);
}

/**
 * out/ 안의 설정 파일을 줄 단위로 읽는다(없으면 빈 목록).
 */
function readLines(name: string): string[] {
  const file = resolve(ROOT, name);
  return existsSync(file) ? readFileSync(file, "utf8").split("\n") : [];
}

/** _headers의 "/*" 묶음만 읽는다(이 사이트는 모든 경로에 같은 헤더를 붙인다). */
const headers = new Headers();
for (const line of readLines("_headers")) {
  const match = /^\s+([\w-]+):\s*(.+)$/.exec(line);
  if (match?.[1] && match[2]) headers.set(match[1], match[2]);
}

/** _redirects의 "원래 대상 200" 규칙(끝의 * 하나) */
const rewrites = readLines("_redirects")
  .map((line) => line.trim().split(/\s+/))
  .filter((parts) => parts.length === 3 && parts[2] === "200")
  .map(([from = "", to = ""]) => ({
    prefix: from.replace(/\*$/, ""),
    splat: from.endsWith("*"),
    to,
  }));

/**
 * _redirects 규칙에 맞으면 대상 경로로 바꾼다(예: /orders/ord-123 → /orders/_).
 */
function rewrite(path: string): string {
  for (const rule of rewrites) {
    if (rule.splat ? path.startsWith(rule.prefix) : path === rule.prefix) return rule.to;
  }
  return path;
}

/**
 * 주소에 해당하는 파일을 찾는다. Cloudflare Pages처럼 /shop → shop.html 또는 shop/index.html도 찾아본다. 없으면 null.
 */
function fileFor(path: string): string | null {
  const candidates = path.endsWith("/")
    ? [`${path}index.html`]
    : [path, `${path}.html`, `${path}/index.html`];
  for (const candidate of candidates) {
    const file = resolve(ROOT, `.${candidate}`);
    if (file !== ROOT && !file.startsWith(`${ROOT}${sep}`)) return null;
    if (existsSync(file) && statSync(file).isFile()) return file;
  }
  return null;
}

/**
 * 파일을 보안 헤더와 함께 응답한다. status로 404 화면(파일은 있지만 상태는 404)도 낼 수 있다.
 */
function respond(file: string, status = 200): Response {
  const response = new Response(Bun.file(file), { status });
  headers.forEach((value, key) => {
    response.headers.set(key, value);
  });
  return response;
}

Bun.serve({
  port: PORT,
  fetch(request) {
    let path: string;
    try {
      path = decodeURIComponent(new URL(request.url).pathname);
    } catch {
      return new Response("Bad Request", { status: 400 });
    }
    const file = fileFor(rewrite(path));
    if (file) return respond(file);
    const notFound = path.startsWith("/en/") ? "en/404.html" : "404.html";
    return respond(resolve(ROOT, notFound), 404);
  },
});

console.log(`Ready: http://localhost:${PORT} (정적 데모 ${ROOT})`);
