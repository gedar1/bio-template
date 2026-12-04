import { afterEach, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  REQUIRED_STEERING,
  validateTemplateContract,
} from "./validate-template-contract.js";

const tempRoots: string[] = [];

function write(root: string, relativePath: string, contents = ""): void {
  const absolutePath = join(root, relativePath);
  mkdirSync(dirname(absolutePath), { recursive: true });
  writeFileSync(absolutePath, contents);
}

function writeJson(root: string, relativePath: string, value: unknown): void {
  write(root, relativePath, JSON.stringify(value));
}

function createBaseTemplate(): string {
  const root = mkdtempSync(join(tmpdir(), "biocore-template-contract-"));
  tempRoots.push(root);

  writeJson(root, "package.json", {
    scripts: {
      "validate-template": "tsx scripts/validate-template-contract.ts --root .",
      build: "tsc --build",
      "build:ts": "tsc --build",
      test: "vitest --run",
    },
  });
  writeJson(root, "tsconfig.json", {});
  writeJson(root, "tsconfig.base.json", {});
  write(root, ".env.example");
  write(root, "README.md");
  write(root, "docs/START_HERE.md");
  write(root, ".gitignore", ".env\n*.db\ndata/\ndist/\n");

  writeJson(root, "packages/core/package.json", { type: "module" });
  writeJson(root, "packages/core/tsconfig.json", {});
  writeJson(root, "packages/core/src/config/registry.json", { cells: [] });
  writeJson(root, "packages/core/src/config/domain-registry.json", {
    cells: [{ type: "example", tools: [] }],
  });
  writeJson(root, "packages/core/src/config/domain-tools.json", {});
  writeJson(root, "packages/core/src/config/tools.json", {});
  write(root, "packages/core/src/config/profileRegistry.ts");
  write(
    root,
    "packages/core/src/config/applicationComposition.ts",
    "export function createApplicationComposition() {}\n",
  );
  write(
    root,
    "packages/core/src/application-cell.ts",
    'import { createApplicationComposition } from "./config/applicationComposition.js";\nimport { runCellServer } from "./cells/CellServer.js";\n',
  );
  write(root, "scripts/validate-template-contract.ts");

  for (const directory of [
    "atoms",
    "cells",
    "config",
    "molecules",
    "organisms",
    "system",
  ]) {
    mkdirSync(join(root, "packages/core/src", directory), { recursive: true });
  }

  for (const steeringFile of REQUIRED_STEERING) {
    write(root, join(".kiro/steering", steeringFile));
  }

  for (const hook of ["validate-template-contract", "update-docs-on-task"]) {
    writeJson(root, `.kiro/hooks/${hook}.kiro.hook`, {
      when: { type: "postTaskExecution" },
      then: { type: "askAgent" },
    });
  }

  return root;
}

function addExampleLayout(root: string): void {
  write(
    root,
    "packages/core/src/config/domain-profile.ts",
    "export const profile = { allowedCells: [], agentFile: 'domain-agent.md' };\n",
  );
  write(root, "packages/core/src/config/domain-agent.md");
  write(
    root,
    "packages/core/src/molecules/ExampleMolecule.ts",
    "export class ExampleMolecule implements IMolecule { initialize() {} dispose() {} }\n",
  );
}

afterEach(() => {
  for (const root of tempRoots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

describe("validateTemplateContract domain layouts", () => {
  it("accepts the example layout", () => {
    const root = createBaseTemplate();
    addExampleLayout(root);

    const result = validateTemplateContract(root);

    expect(result.issues).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it("accepts a composition layout without the example domain files", () => {
    const root = createBaseTemplate();

    const result = validateTemplateContract(root);

    expect(result.issues).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it("accepts a composition vertical that keeps domain-profile.ts", () => {
    const root = createBaseTemplate();
    write(
      root,
      "packages/core/src/config/domain-profile.ts",
      "export const profile = { allowedCells: [], agentFile: 'ledger-agent.md' };\n",
    );

    const result = validateTemplateContract(root);

    expect(result.issues).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it("rejects an incomplete example layout instead of treating it as composition", () => {
    const root = createBaseTemplate();
    write(
      root,
      "packages/core/src/molecules/ExampleMolecule.ts",
      "export class ExampleMolecule implements IMolecule { initialize() {} dispose() {} }\n",
    );

    const result = validateTemplateContract(root);

    expect(result.valid).toBe(false);
    expect(result.issues.map((issue) => issue.path)).toEqual(
      expect.arrayContaining([
        "packages/core/src/config/domain-profile.ts",
        "packages/core/src/config/domain-agent.md",
      ]),
    );
  });
});
