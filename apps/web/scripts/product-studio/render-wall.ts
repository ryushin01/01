/**
 * 사진 벽 그림 만들기: bun run --filter @01/web wall:render
 *
 * 상품 48개를 각도·거리·배경지를 바꿔 8장씩(모두 384장) 그려 public/wall에 이어 붙인 그림과 크게 볼 그림으로 저장한다.
 * 배경지는 상품의 대표 색(toneOf)과 같은 계열이라, 벽을 색으로 늘어놓으면 색이 이어져 보인다.
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { CATEGORIES, PRODUCTS } from "@01/catalog";
import { LARGE, SHOTS, SMALL } from "../../src/_pages/shop/model/sheet";
import { type Tone, toneOf } from "../../src/_pages/shop/model/tone";
import { openStudio, saveDataUrl } from "./open";
import type { Shot } from "./studio";

// 색 계열마다 배경지 여덟 장(가운데 색, 가장자리 색)
const PAPERS: Record<Tone, [string, string][]> = {
  black: [
    ["#8d9196", "#3c4046"],
    ["#e9e6e0", "#bcb7af"],
    ["#4a5058", "#14161a"],
    ["#c6512e", "#6d2413"],
    ["#a9b2b8", "#5f6a72"],
    ["#dfd6c8", "#a89a86"],
    ["#5d6a74", "#232a31"],
    ["#f0b06a", "#a9562a"],
  ],
  gray: [
    ["#c9ccce", "#868b90"],
    ["#6e7a86", "#2f3841"],
    ["#eceae6", "#c3beb6"],
    ["#93a7b4", "#4d6272"],
    ["#b8aea2", "#736a60"],
    ["#52606d", "#1d252d"],
    ["#d8c4ac", "#927a60"],
    ["#a3abb0", "#565e65"],
  ],
  silver: [
    ["#dfe7ec", "#9fb0bc"],
    ["#4b6070", "#16222c"],
    ["#f3f1ed", "#cfcac2"],
    ["#a9c4d2", "#5d8196"],
    ["#35414c", "#0d1319"],
    ["#c8d2c9", "#84958a"],
    ["#8fb0bf", "#3e6273"],
    ["#e8dccd", "#b5a28b"],
  ],
  ivory: [
    ["#fbf5ea", "#dccdb4"],
    ["#d9c3a5", "#96795a"],
    ["#b9d0d8", "#6f93a1"],
    ["#f2dcc8", "#cf9f7c"],
    ["#e9e0d2", "#b7a88f"],
    ["#8aa4a6", "#46605f"],
    ["#f6ead2", "#d8b878"],
    ["#c5b5a4", "#7d6a59"],
  ],
  gold: [
    ["#f3d08a", "#b97a2a"],
    ["#e39a4c", "#8d4318"],
    ["#fbeccb", "#ddb66f"],
    ["#5a3a1e", "#1d1108"],
    ["#d8652f", "#7c2a11"],
    ["#e9c9a0", "#a87a48"],
    ["#7f8f6a", "#3e4a30"],
    ["#f7b56b", "#c25f2a"],
  ],
  rose: [
    ["#f6d3c6", "#cf8f7c"],
    ["#d98a78", "#8a3f35"],
    ["#fae9e0", "#e0b6a4"],
    ["#a8524c", "#4f1d1e"],
    ["#efb79a", "#b76a4a"],
    ["#c9a8a4", "#7e5a5a"],
    ["#f2c6b2", "#c07a62"],
    ["#6f3a3d", "#2a1214"],
  ],
  brown: [
    ["#c99a6c", "#70461f"],
    ["#ecd6b8", "#b48c5c"],
    ["#8a5632", "#38200f"],
    ["#dd9a5a", "#8f4a1c"],
    ["#f3e6d2", "#cdb08a"],
    ["#a9764a", "#553116"],
    ["#b7a07e", "#6b5637"],
    ["#d0703a", "#73300f"],
  ],
  red: [
    ["#c9503f", "#6a1a18"],
    ["#f0c2b0", "#c07a66"],
    ["#8a2530", "#35090f"],
    ["#e88a63", "#a2391f"],
    ["#f5e2d8", "#d9ab98"],
    ["#a8323a", "#4a0e15"],
    ["#d9a08c", "#8f4d3e"],
    ["#5b1a24", "#1e060b"],
  ],
  green: [
    ["#9db58a", "#4a6238"],
    ["#dfe6cf", "#a3b48a"],
    ["#3f6b52", "#12291d"],
    ["#c7cf9a", "#7c8a48"],
    ["#6f9a84", "#2c5241"],
    ["#eef0e2", "#c2cab0"],
    ["#547a4a", "#1f3519"],
    ["#a8c8b8", "#5a8a76"],
  ],
  blue: [
    ["#8fb8d8", "#3a6a96"],
    ["#dbe8f0", "#9dbbd0"],
    ["#2f5688", "#0d1f3a"],
    ["#5fa3b8", "#1f5468"],
    ["#b8d0e4", "#6a94b8"],
    ["#1f3a63", "#081326"],
    ["#4a86b8", "#173f66"],
    ["#a5d0d4", "#4f8f98"],
  ],
};

// 여덟 장의 구도: 정면, 좌우로 돌림, 높은 곳, 낮은 곳, 가까이, 뒤쪽, 세부
const SHOT_LIST: Omit<Shot, "paper" | "aim">[] = [
  { turn: 0, lift: 0, zoom: 1 },
  { turn: 0.7, lift: 0.1, zoom: 1.08 },
  { turn: -0.8, lift: 0.05, zoom: 1.02 },
  { turn: 0.3, lift: 0.45, zoom: 1.1 },
  { turn: -0.35, lift: -0.08, zoom: 1.45 },
  { turn: 2.6, lift: 0.18, zoom: 1 },
  { turn: 1.25, lift: 0.3, zoom: 1.25 },
  { turn: -0.15, lift: 0.22, zoom: 2 },
];

const outDir = path.resolve(import.meta.dir, "../../public/wall");
mkdirSync(path.join(outDir, "shots"), { recursive: true });
const { page, close } = await openStudio("metal");
const started = performance.now();
for (const [at, product] of PRODUCTS.entries()) {
  const papers = PAPERS[toneOf(product)];
  const within = PRODUCTS.filter((other) => other.category === product.category).indexOf(product);
  const flat = product.render.kind === "suits" || product.render.kind === "ties";
  const jobs = SHOT_LIST.slice(0, SHOTS).map((shot, index) => ({
    shot: {
      ...shot,
      // 눕혀 찍는 옷은 조금만 돌려야 옷으로 보인다.
      turn: flat ? shot.turn * 0.22 : shot.turn,
      lift: flat ? -Math.abs(shot.lift) * 0.8 : shot.lift,
      // 고리 모양은 가까이 갈수록 앞쪽 테두리를 본다.
      aim:
        product.render.kind === "bracelets" || product.render.kind === "necklaces"
          ? (shot.zoom - 1) * 0.55
          : 0,
      paper: papers[(index + at) % papers.length] ?? null,
    },
    places: [
      { sheet: "all", index: at * SHOTS + index, ...SMALL },
      { sheet: product.category, index: within * SHOTS + index, ...LARGE },
    ],
  }));
  const big = await page.evaluate(
    ({ spec, seed, jobs }) =>
      jobs.map(({ shot, places }) => window.renderTile(spec, seed, shot, places)),
    { spec: product.render, seed: at + 11, jobs },
  );
  for (const [index, url] of big.entries())
    saveDataUrl(path.join(outDir, `shots/${product.slug}-${index + 1}.webp`), url);
}
for (const sheet of ["all", ...CATEGORIES])
  saveDataUrl(
    path.join(outDir, `${sheet}.webp`),
    await page.evaluate(({ sheet, quality }) => window.sheetUrl(sheet, quality), {
      sheet,
      quality: sheet === "all" ? 0.68 : 0.76,
    }),
  );
await close();
console.log(`384장 ${Math.round((performance.now() - started) / 1000)}초`);
