/**
 * 스튜디오 페이지를 여는 일. 상품 그림(render.ts)과 사진 벽(render-wall.ts)이 함께 쓴다.
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

/**
 * @param angle 그래픽 방식. 상품 그림은 어느 컴퓨터에서나 같은 결과가 나오게 swiftshader로 그린다.
 */
export async function openStudio(angle: "swiftshader" | "metal") {
  // 스튜디오 코드(three.js 포함)를 브라우저에서 돌릴 수 있게 한 파일로 묶는다(Bun의 번들러).
  const build = await Bun.build({
    entrypoints: [path.join(import.meta.dir, "studio.ts")],
    target: "browser",
    minify: false,
  });
  if (!build.success) {
    console.error(build.logs);
    throw new Error("스튜디오 묶기 실패");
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
    args: [`--use-angle=${angle}`, "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
  });
  const page = await browser.newPage();
  page.on("console", (message) => {
    if (message.type() === "error") console.error("[studio]", message.text());
  });
  await page.goto(`http://localhost:${server.port}/`);
  await page.waitForFunction(() => window.studioReady === true, null, { timeout: 60000 });
  const close = async () => {
    await browser.close();
    server.stop();
  };
  return { page, close };
}

/**
 * 페이지가 돌려준 data URL(base64로 쓴 그림)을 파일로 저장한다.
 */
export function saveDataUrl(file: string, dataUrl: string) {
  const base64 = dataUrl.split(",")[1] ?? "";
  writeFileSync(file, Buffer.from(base64, "base64"));
}
