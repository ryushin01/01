import { defineConfig } from "drizzle-kit";

// `bun run db:generate`로 src/shared/db/schema.ts에서 마이그레이션 SQL을 만든다.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/shared/db/schema.ts",
  out: "./drizzle",
});
