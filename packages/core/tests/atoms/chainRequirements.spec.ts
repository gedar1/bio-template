import { describe, expect, it } from "vitest";
import { collectRequirements } from "../../src/atoms/chainRequirements.js";
import type { ChainRequirement } from "../../src/config/chainSchema.js";

const url: ChainRequirement = {
  name: "url",
  extractor: "url",
  ask: "¿Qué URL?",
};
const text: ChainRequirement = {
  name: "texto",
  extractor: "text",
  ask: "¿Qué texto?",
};
const optionalUrl: ChainRequirement = {
  name: "url",
  extractor: "url",
  ask: "¿Qué URL?",
  optional: true,
};

/** Extractor de prueba: devuelve un valor fijo por nombre de dato, o null si no está. */
const found =
  (values: Record<string, string>) =>
  (requirement: ChainRequirement): string | null =>
    values[requirement.name] ?? null;

describe("collectRequirements", () => {
  it("está completo cuando todos los datos se encuentran", () => {
    const result = collectRequirements(
      [url, text],
      {},
      found({ url: "https://example.com", texto: "contenido" }),
    );

    expect(result).toEqual({
      status: "complete",
      values: { url: "https://example.com", texto: "contenido" },
    });
  });

  it("pide el primer dato obligatorio que falta, en orden", () => {
    const result = collectRequirements(
      [url, text],
      {},
      found({ texto: "contenido" }),
    );

    expect(result.status).toBe("missing");
    if (result.status === "missing") {
      expect(result.requirement.name).toBe("url");
      expect(result.values).toEqual({});
    }
  });

  it("no vuelve a extraer un dato que ya se conoce", () => {
    const seen: string[] = [];
    const result = collectRequirements(
      [url, text],
      { url: "https://example.com" },
      (requirement) => {
        seen.push(requirement.name);
        return requirement.name === "texto" ? "contenido" : null;
      },
    );

    expect(seen).toEqual(["texto"]);
    expect(result).toEqual({
      status: "complete",
      values: { url: "https://example.com", texto: "contenido" },
    });
  });

  it("un dato opcional ausente no se pregunta y queda como undefined", () => {
    const result = collectRequirements(
      [text, optionalUrl],
      {},
      found({ texto: "contenido" }),
    );

    expect(result.status).toBe("complete");
    if (result.status === "complete") {
      expect(result.values.url).toBeUndefined();
      expect("url" in result.values).toBe(true);
    }
  });

  it("un dato opcional presente se guarda", () => {
    const result = collectRequirements(
      [text, optionalUrl],
      {},
      found({ texto: "contenido", url: "https://example.com" }),
    );

    expect(result).toEqual({
      status: "complete",
      values: { texto: "contenido", url: "https://example.com" },
    });
  });

  it("un obligatorio que falta se pide aunque haya un opcional antes", () => {
    const result = collectRequirements(
      [optionalUrl, text],
      {},
      found({ url: "https://example.com" }),
    );

    expect(result.status).toBe("missing");
    if (result.status === "missing") {
      expect(result.requirement.name).toBe("texto");
    }
  });
});
