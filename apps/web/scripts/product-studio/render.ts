/**
 * 상품 이미지 만들기: bun run products:render [slug ...]
 *
 * studio.ts를 브라우저용으로 묶어 임시 서버에 올리고, Playwright Chromium(WebGL)으로 그린 결과를 저장한다.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PRODUCTS } from "@01/catalog";
import { chromium } from "@playwright/test";

// 명령줄에 slug를 주면 그 상품만, 없으면 48개 전부 다시 만든다.
const root = path.resolve(import.meta.dir, "../..");
const args = process.argv.slice(2);
const only = args.filter((arg) => !arg.startsWith("--"));

// 스튜디오 코드(three.js 포함)를 브라우저에서 돌릴 수 있게 한 파일로 묶는다(Bun의 번들러).
const build = await Bun.build({
  entrypoints: [path.join(import.meta.dir, "studio.ts")],
  target: "browser",
  minify: false,
});
if (!build.success) {
  console.error(build.logs);
  process.exit(1);
}
const bundle = await build.outputs[0]?.text();

// 묶은 스튜디오를 내주는 임시 서버(포트 0 = 빈 포트)
const server = Bun.serve({
  port: 0,
  fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/studio.js")
      return new Response(bundle, { headers: { "content-type": "text/javascript" } });
    return new Response(
      '<!doctype html><html><body style="margin:0"><script type="module" src="/studio.js"></script></body></html>',
      {
        headers: { "content-type": "text/html" },
      },
    );
  },
});

// WebGL을 쓸 수 있는 Chromium을 띄워 스튜디오 페이지를 연다. 준비가 끝나면 페이지가 window.studioReady를 켠다.
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage();
page.on("console", (message) => {
  if (message.type() === "error") console.error("[studio]", message.text());
});
await page.goto(`http://localhost:${server.port}/`);
await page.waitForFunction(() => window.studioReady === true, null, { timeout: 60000 });

/**
 * 페이지가 돌려준 data URL(base64로 쓴 그림)을 파일로 저장한다.
 */
function saveDataUrl(file: string, dataUrl: string) {
  const base64 = dataUrl.split(",")[1] ?? "";
  writeFileSync(file, Buffer.from(base64, "base64"));
}

const outDir = path.join(root, "public/products");
mkdirSync(outDir, { recursive: true });
const targets = only.length ? PRODUCTS.filter((product) => only.includes(product.slug)) : PRODUCTS;
// 상품마다: 페이지 안의 렌더 함수를 불러 그림을 받고 public/products/<slug>.webp로 저장한다.
for (const [index, product] of targets.entries()) {
  const started = performance.now();
  const dataUrl = await page.evaluate(({ spec, seed }) => window.renderProduct(spec, seed), {
    spec: product.render,
    seed: index + 11,
  });
  saveDataUrl(path.join(outDir, `${product.slug}.webp`), dataUrl);
  console.log(`${product.slug} (${Math.round(performance.now() - started)}ms)`);
}

await browser.close();
server.stop();
