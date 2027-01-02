/**
 * 이벤트 그림 만들기: bun run --filter @01/web event:render
 *
 * 카테고리마다 할인율이 큰 상품 둘을 배경 없이 그려 public/event/<카테고리>.webp와 <카테고리>-2.webp로 저장한다.
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { CATEGORIES, PRODUCTS, productsIn } from "@01/catalog";
import { openStudio, saveDataUrl } from "./open";

// 찍는 각도와 크기. 반지는 구멍이 보이게 돌리고, 작은 것은 당겨 찍어 나란히 걸을 때 크기가 맞게 한다.
const SHOTS = {
  suits: { turn: 0.14, lift: 0, zoom: 1.3, aim: 0 },
  ties: { turn: 0.14, lift: 0, zoom: 1.12, aim: 0 },
  sunglasses: { turn: 0.45, lift: 0.14, zoom: 1.45, aim: 0 },
  bracelets: { turn: 0.45, lift: 0.14, zoom: 1.4, aim: 0 },
  necklaces: { turn: 0.45, lift: 0.14, zoom: 1.4, aim: 0 },
  rings: { turn: 1.15, lift: 0.3, zoom: 1.7, aim: 0 },
} as const;
const outDir = path.resolve(import.meta.dir, "../../public/event");
mkdirSync(outDir, { recursive: true });
const { page, close } = await openStudio("metal");
for (const category of CATEGORIES) {
  const picks = [...productsIn(category)]
    .sort((a, b) => b.discountRate - a.discountRate)
    .slice(0, 2);
  for (const [order, product] of picks.entries()) {
    const url = await page.evaluate(
      ({ spec, seed, shot }) => window.renderCutout(spec, seed, shot),
      {
        spec: product.render,
        seed: PRODUCTS.indexOf(product) + 11,
        shot: SHOTS[category],
      },
    );
    saveDataUrl(path.join(outDir, `${category}${order ? "-2" : ""}.webp`), url);
    console.log(category, product.slug);
  }
}
await close();
