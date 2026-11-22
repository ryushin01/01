/**
 * 상품 이미지 만들기: bun run products:render [slug ...]
 * 지구 육지 마스크 만들기: bun run products:render --landmask <Blue Marble 등장방형 이미지 경로>
 *
 * studio.ts를 브라우저용으로 묶어 임시 서버에 올리고, Playwright Chromium(WebGL)으로 그린 결과를 저장한다.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PRODUCTS } from "@01/catalog";
import { chromium } from "@playwright/test";

const root = path.resolve(import.meta.dir, "../..");
const args = process.argv.slice(2);
const landmaskIndex = args.indexOf("--landmask");
const landmaskSource = landmaskIndex >= 0 ? args[landmaskIndex + 1] : undefined;
const only = args.filter(
  (arg, index) => !arg.startsWith("--") && (landmaskIndex < 0 || index !== landmaskIndex + 1),
);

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

const server = Bun.serve({
  port: 0,
  fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/studio.js")
      return new Response(bundle, { headers: { "content-type": "text/javascript" } });
    if (url.pathname === "/source.png" && landmaskSource)
      return new Response(Bun.file(landmaskSource));
    return new Response(
      '<!doctype html><html><body style="margin:0"><script type="module" src="/studio.js"></script></body></html>',
      {
        headers: { "content-type": "text/html" },
      },
    );
  },
});

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage();
page.on("console", (message) => {
  if (message.type() === "error") console.error("[studio]", message.text());
});
await page.goto(`http://localhost:${server.port}/`);
await page.waitForFunction(() => window.studioReady === true, null, { timeout: 60000 });

function saveDataUrl(file: string, dataUrl: string) {
  const base64 = dataUrl.split(",")[1] ?? "";
  writeFileSync(file, Buffer.from(base64, "base64"));
}

if (landmaskSource) {
  const dataUrl = await page.evaluate(() => window.makeLandmask("/source.png", 720));
  const file = path.join(root, "public/textures/earth-landmask.png");
  mkdirSync(path.dirname(file), { recursive: true });
  saveDataUrl(file, dataUrl);
  console.log(`육지 마스크 → ${path.relative(root, file)}`);
} else {
  const outDir = path.join(root, "public/products");
  mkdirSync(outDir, { recursive: true });
  const targets = only.length
    ? PRODUCTS.filter((product) => only.includes(product.slug))
    : PRODUCTS;
  for (const [index, product] of targets.entries()) {
    const started = performance.now();
    const dataUrl = await page.evaluate(({ spec, seed }) => window.renderProduct(spec, seed), {
      spec: product.render,
      seed: index + 11,
    });
    saveDataUrl(path.join(outDir, `${product.slug}.webp`), dataUrl);
    console.log(`${product.slug} (${Math.round(performance.now() - started)}ms)`);
  }
}

await browser.close();
server.stop();
