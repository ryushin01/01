/**
 * 상품 이미지 만들기: bun run products:render [slug ...]
 *
 * studio.ts를 브라우저용으로 묶어 임시 서버에 올리고, Playwright Chromium(WebGL)으로 그린 결과를 저장한다.
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { PRODUCTS } from "@01/catalog";
import { openStudio, saveDataUrl } from "./open";

// 명령줄에 slug를 주면 그 상품만, 없으면 48개 전부 다시 만든다.
const root = path.resolve(import.meta.dir, "../..");
const args = process.argv.slice(2);
const only = args.filter((arg) => !arg.startsWith("--"));

const { page, close } = await openStudio("swiftshader");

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

await close();
