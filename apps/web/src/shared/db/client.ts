import "server-only";
import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { serverEnv } from "../config/server-env";
import { migrate } from "./migrate";
import * as schema from "./schema";

export type Database = ReturnType<typeof drizzle<typeof schema>>;

/**
 * PGlite 하나를 프로세스 전체에서 같이 쓴다(서버 모드, NEXT_PUBLIC_DEMO=0). PGLITE_DATA_DIR(기본 .pglite) 폴더에 저장한다.
 * 공개 데모(정적 내보내기)는 서버가 없어 이 DB 대신 브라우저 데모 DB(shared/demo)를 쓴다.
 */
const globalForDb = globalThis as typeof globalThis & { __zeroOneDb?: Promise<Database> };

async function open(): Promise<Database> {
  const dataDir = serverEnv.PGLITE_DATA_DIR ?? ".pglite";
  if (!dataDir.startsWith("memory://")) mkdirSync(dataDir, { recursive: true });
  const client = await PGlite.create(dataDir);
  const db = drizzle({ client, schema });
  await migrate(client);
  return db;
}

export function getDb(): Promise<Database> {
  if (!globalForDb.__zeroOneDb) {
    globalForDb.__zeroOneDb = open().catch((error: unknown) => {
      globalForDb.__zeroOneDb = undefined;
      throw error;
    });
  }
  return globalForDb.__zeroOneDb;
}

export { schema };
