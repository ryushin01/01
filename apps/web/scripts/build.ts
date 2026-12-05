/**
 * 웹 프로덕션 빌드(bun run build).
 * - 데모(기본, NEXT_PUBLIC_DEMO가 비었거나 "1"): 서버 없이 정적으로 두 번 내보내 out/ 하나로 합친다.
 *   한국어판은 /, 영어판(DEMO_LOCALE=en, basePath /en)은 /en 아래. Cloudflare Pages가 읽는
 *   out/_headers(보안 헤더, 서버 모드와 같은 값)와 out/_redirects(브라우저에서 생긴 주문 번호 주소)도 쓴다.
 * - NEXT_PUBLIC_DEMO=0: 지금까지처럼 next build(Better Auth + PGlite 서버, next start로 띄움)
 */
import { existsSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pagesHeadersFile } from "../src/shared/config/security-headers";

const WEB = resolve(import.meta.dir, "..");
const OUT = resolve(WEB, "out");
const KO = resolve(WEB, ".out-ko");
const EN = resolve(WEB, ".out-en");

function nextBuild(env: Record<string, string>): void {
  const result = Bun.spawnSync(["bunx", "next", "build"], {
    cwd: WEB,
    env: { ...process.env, ...env },
    stdout: "inherit",
    stderr: "inherit",
  });
  if (result.exitCode !== 0) process.exit(result.exitCode ?? 1);
}

/** 브라우저에서 생긴 주문 번호(/orders/<번호>)는 미리 만든 한 화면(/orders/_)이 받는다. */
const PAGES_REDIRECTS = ["/orders/ord-* /orders/_ 200", "/en/orders/ord-* /en/orders/_ 200"];

if (process.env.NEXT_PUBLIC_DEMO === "0") {
  nextBuild({});
} else {
  for (const dir of [OUT, KO, EN]) rmSync(dir, { recursive: true, force: true });
  nextBuild({ DEMO_LOCALE: "ko" });
  renameSync(OUT, KO);
  nextBuild({ DEMO_LOCALE: "en" });
  renameSync(OUT, EN);
  renameSync(KO, OUT);
  renameSync(EN, resolve(OUT, "en"));
  // /en은 en.html로 받는다(폴더 en/과 함께 있어도 /en → /en/로 돌리지 않게).
  const enIndex = resolve(OUT, "en/index.html");
  if (existsSync(enIndex)) renameSync(enIndex, resolve(OUT, "en.html"));
  writeFileSync(
    resolve(OUT, "_headers"),
    pagesHeadersFile({
      dev: false,
      realtimeUrls: [process.env.NEXT_PUBLIC_REALTIME_URL, process.env.NEXT_PUBLIC_MQTT_URL],
    }),
  );
  writeFileSync(resolve(OUT, "_redirects"), `${PAGES_REDIRECTS.join("\n")}\n`);
  console.log(`정적 데모: ${OUT} (한국어 /, 영어 /en)`);
}
