import type { PGlite } from "@electric-sql/pglite";
import { MIGRATIONS } from "./migrations.gen";

/** 아직 적용하지 않은 마이그레이션만 차례로 적용한다. */
export async function migrate(client: PGlite): Promise<void> {
  await client.exec(
    `CREATE TABLE IF NOT EXISTS "_migrations" ("name" text PRIMARY KEY, "applied_at" timestamp NOT NULL DEFAULT now())`,
  );
  const applied = await client.query<{ name: string }>(`SELECT "name" FROM "_migrations"`);
  const done = new Set(applied.rows.map((row) => row.name));
  for (const migration of MIGRATIONS) {
    if (done.has(migration.name)) continue;
    await client.transaction(async (tx) => {
      for (const statement of migration.statements) await tx.exec(statement);
      await tx.query(`INSERT INTO "_migrations" ("name") VALUES ($1)`, [migration.name]);
    });
  }
}
