/**
 * 이벤트 그림 만들기: bun run --filter @01/web event:render
 *
 * 카테고리마다 할인율이 가장 큰 상품을 배경 없이 그려 public/event/<카테고리>.webp로 저장한다.
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { CATEGORIES, PRODUCTS, productsIn } from "@01/catalog";
import { openStudio, saveDataUrl } from "./open";

const outDir = path.resolve(import.meta.dir, "../../public/event");
mkdirSync(outDir, { recursive: true });
const { page, close } = await openStudio("metal");
for (const category of CATEGORIES) {
  const product = [...productsIn(category)].sort((a, b) => b.discountRate - a.discountRate)[0];
  if (!product) continue;
  const flat = category === "suits" || category === "ties";
  const url = await page.evaluate(({ spec, seed, shot }) => window.renderCutout(spec, seed, shot), {
    spec: product.render,
    seed: PRODUCTS.indexOf(product) + 11,
    shot: { turn: flat ? 0.14 : 0.45, lift: flat ? 0 : 0.14, zoom: 1.12, aim: 0 },
  });
  saveDataUrl(path.join(outDir, `${category}.webp`), url);
  console.log(category, product.slug);
}
await close();
