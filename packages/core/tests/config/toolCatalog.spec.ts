import { describe, expect, it } from "vitest";
import {
  buildJevToolCatalog,
  mergeToolDescriptions,
} from "../../src/config/toolCatalog.js";
import { BioCoreError } from "../../src/errors.js";

describe("catálogo de Jev", () => {
  it("la célula de dominio ve sus herramientas y no las del motor", () => {
    const catalog = buildJevToolCatalog(["example"]);

    expect(catalog).toHaveProperty("create_record");
    expect(catalog).toHaveProperty("list_records");
    expect(catalog).not.toHaveProperty("db_insert");
  });

  it("la célula de memoria ve las herramientas del motor y no las del dominio", () => {
    const catalog = buildJevToolCatalog(["memory"]);

    expect(catalog).toHaveProperty("db_insert");
    expect(catalog).not.toHaveProperty("create_record");
  });
});

describe("mergeToolDescriptions", () => {
  it("une los archivos sin perder entradas", () => {
    expect(mergeToolDescriptions([{ a: "uno" }, { b: "dos" }])).toEqual({
      a: "uno",
      b: "dos",
    });
  });

  it("falla si una herramienta aparece en dos archivos", () => {
    expect(() => mergeToolDescriptions([{ a: "uno" }, { a: "otra" }])).toThrow(
      BioCoreError,
    );
  });
});
