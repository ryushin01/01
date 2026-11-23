import { describe, expect, test } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "../db/migrate";
import * as schema from "../db/schema";
import { ensureUserRow } from "./ensure-user";

async function freshDb() {
  const client = await PGlite.create("memory://");
  await migrate(client);
  return drizzle({ client, schema });
}

describe("ensureUserRow", () => {
  test("다른 인스턴스에서 가입해 이 인스턴스 DB에 없는 사용자를 채운다", async () => {
    const db = await freshDb();
    await ensureUserRow(db, {
      id: "u1",
      name: "손님",
      email: "guest@example.com",
      role: "customer",
    });
    const rows = await db.select().from(schema.user);
    expect(rows.map((row) => row.email)).toEqual(["guest@example.com"]);
  });

  test("이미 있으면 두 번 넣지 않는다", async () => {
    const db = await freshDb();
    const input = { id: "u1", name: "손님", email: "guest@example.com", role: "customer" as const };
    await ensureUserRow(db, input);
    await ensureUserRow(db, input);
    expect(await db.select().from(schema.user)).toHaveLength(1);
  });
});
