/**
 * 상품을 한 바퀴 돌려 찍기: bun run --filter @01/web turn:render [slug ...]
 *
 * 상품 사진과 같은 배경·거리에서 16번 나눠 돌려 찍고, 상품마다 한 장(4×4)으로 이어 붙여 public/turn/<slug>.webp로 저장한다.
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { PRODUCTS } from "@01/catalog";
import { TURN } from "../../src/_pages/product/model/turn";
import { openStudio, saveDataUrl } from "./open";

const outDir = path.resolve(import.meta.dir, "../../public/turn");
mkdirSync(outDir, { recursive: true });
const only = process.argv.slice(2);
const { page, close } = await openStudio("metal");
for (const [index, product] of PRODUCTS.entries()) {
  if (only.length && !only.includes(product.slug)) continue;
  const url = await page.evaluate(
    ({ spec, seed, slug, turn }) => {
      const place = {
        sheet: slug,
        tile: turn.size,
        columns: turn.columns,
        rows: turn.frames / turn.columns,
      };
      for (let frame = 0; frame < turn.frames; frame++)
        window.renderTile(
          spec,
          seed,
          { turn: (frame / turn.frames) * Math.PI * 2, lift: 0, zoom: 1, aim: 0, paper: null },
          [{ ...place, index: frame }],
        );
      return window.sheetUrl(slug, 0.78);
    },
    { spec: product.render, seed: index + 11, slug: product.slug, turn: TURN },
  );
  saveDataUrl(path.join(outDir, `${product.slug}.webp`), url);
}
await close();
console.log("돌려 보기 그림을 만들었습니다.");
