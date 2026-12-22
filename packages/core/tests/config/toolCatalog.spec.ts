import { describe, expect, it } from "vitest";
import {
  buildJevToolCatalog,
  buildToolCatalogEntries,
  validateToolCatalog,
} from "../../src/config/toolCatalog.js";

describe("toolCatalog", () => {
  it("filtra por célula y conserva el catálogo Jev", () => {
    const entries = buildToolCatalogEntries(["sensory"]);
    const catalog = buildJevToolCatalog(["sensory"]);

    expect(entries.length).toBeGreaterThan(0);
    expect(Object.keys(catalog)).toContain("scrape_url");
    expect(entries.every((entry) => entry.cell === "sensory")).toBe(true);
  });

  it("valida nombre, descripción y célula", () => {
    expect(
      validateToolCatalog([
        { name: "ok", description: "Descripción", cell: "memory" },
      ]),
    ).toEqual([]);

    expect(
      validateToolCatalog([
        { name: "", description: "", cell: "" },
      ]),
    ).toEqual([
      { tool: "", reason: "empty_name" },
      { tool: "", reason: "empty_description" },
      { tool: "", reason: "missing_cell" },
    ]);
  });
});
