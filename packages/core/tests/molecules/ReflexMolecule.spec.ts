import { afterEach, describe, expect, it } from "vitest";
import Database from "better-sqlite3";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ReflexMolecule } from "../../src/molecules/ReflexMolecule.js";

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

describe("ReflexMolecule", () => {
  it("no elimina tablas obsoletas al inicializar", async () => {
    const dir = mkdtempSync(join(tmpdir(), "reflex-migration-"));
    tempDirs.push(dir);
    const dbPath = join(dir, "reflex.db");
    const db = new Database(dbPath);
    db.exec(
      "CREATE TABLE reflexes_atomic (id INTEGER); CREATE TABLE reflex_dependencies (id INTEGER);",
    );
    db.close();

    const molecule = new ReflexMolecule(dbPath);
    await molecule.initialize();
    await molecule.dispose();

    const check = new Database(dbPath);
    const tables = check
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all() as Array<{ name: string }>;
    check.close();

    expect(tables.map((table) => table.name)).toEqual(
      expect.arrayContaining(["reflexes_atomic", "reflex_dependencies"]),
    );
  });
});
