import "server-only";
import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { isDemo } from "../config/env";
import { serverEnv } from "../config/server-env";
import { migrate } from "./migrate";
import * as schema from "./schema";
import { seedDemo } from "./seed";

export type Database = ReturnType<typeof drizzle<typeof schema>>;

/**
 * PGlite 하나를 프로세스 전체에서 같이 쓴다.
 * - 데모 모드(NEXT_PUBLIC_DEMO=1): 메모리(memory://) + 데모 시드. 서버가 다시 시작되면 처음 상태로 돌아간다.
 * - 그 밖: PGLITE_DATA_DIR(기본 .pglite) 폴더에 저장한다.
 */
const globalForDb = globalThis as typeof globalThis & { __zeroOneDb?: Promise<Database> };

async function open(): Promise<Database> {
  const dataDir = isDemo ? "memory://" : (serverEnv.PGLITE_DATA_DIR ?? ".pglite");
  if (!dataDir.startsWith("memory://")) mkdirSync(dataDir, { recursive: true });
  const client = await PGlite.create(dataDir);
  const db = drizzle({ client, schema });
  await migrate(client);
  if (isDemo) await seedDemo(db);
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
