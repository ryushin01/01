/**
 * drizzle/*.sql 마이그레이션을 TS 모듈(src/shared/db/migrations.gen.ts)로 옮긴다.
 * 서버리스(Vercel)에서도 파일 경로 걱정 없이 번들에 들어가게 하려는 것.
 * 실행: bun run db:generate (drizzle-kit generate 뒤에 자동 실행)
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dir, "..");
const dir = path.join(root, "drizzle");
const files = readdirSync(dir)
  .filter((file) => file.endsWith(".sql"))
  .sort();

const entries = files.map((file) => {
  const sql = readFileSync(path.join(dir, file), "utf8");
  const statements = sql
    .split("--> statement-breakpoint")
    .map((statement) => statement.trim())
    .filter(Boolean);
  return { name: file.replace(/\.sql$/, ""), statements };
});

const body = `// 자동 생성 파일입니다. 직접 고치지 말고 \`bun run db:generate\`를 실행하세요.
export const MIGRATIONS: ReadonlyArray<{ name: string; statements: readonly string[] }> = ${JSON.stringify(entries, null, 2)};
`;
writeFileSync(path.join(root, "src/shared/db/migrations.gen.ts"), body);
console.log(`migrations.gen.ts: ${entries.length}개`);
