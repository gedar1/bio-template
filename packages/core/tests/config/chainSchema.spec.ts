import { describe, expect, it } from "vitest";
import { ChainDefinitionSchema } from "../../src/config/chainSchema.js";

function chain(respond?: string): Record<string, unknown> {
  return {
    id: "consulta-prueba",
    description: "Cadena de prueba",
    requires: [],
    steps: [{ cell: "memory", tool: "db_find", args: {} }],
    done: "Listo.",
    ...(respond !== undefined ? { respond } : {}),
  };
}

describe("ChainDefinitionSchema respond", () => {
  it("es opcional", () => {
    expect(ChainDefinitionSchema.parse(chain()).respond).toBeUndefined();
  });

  it("acepta tool", () => {
    expect(ChainDefinitionSchema.parse(chain("tool")).respond).toBe("tool");
  });

  it("rechaza otros valores", () => {
    expect(ChainDefinitionSchema.safeParse(chain("model")).success).toBe(false);
  });
});

function chainWith(
  requires: unknown[],
  args: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    id: "consulta-prueba",
    description: "Cadena de prueba",
    requires,
    steps: [{ cell: "memory", tool: "db_find", args }],
    done: "Listo.",
  };
}

describe("ChainDefinitionSchema requires", () => {
  it("admite hasta tres datos", () => {
    const result = ChainDefinitionSchema.safeParse(
      chainWith([
        { name: "url", extractor: "url", ask: "¿URL?" },
        { name: "texto", extractor: "text", ask: "¿Texto?" },
        { name: "otra", extractor: "url", ask: "¿Otra URL?" },
      ]),
    );

    expect(result.success).toBe(true);
  });

  it("rechaza más de tres datos", () => {
    const result = ChainDefinitionSchema.safeParse(
      chainWith([
        { name: "url", extractor: "url", ask: "¿URL?" },
        { name: "texto", extractor: "text", ask: "¿Texto?" },
        { name: "otra", extractor: "url", ask: "¿Otra URL?" },
        { name: "cuarta", extractor: "text", ask: "¿Cuarta?" },
      ]),
    );

    expect(result.success).toBe(false);
  });

  it("acepta retry y optional", () => {
    const result = ChainDefinitionSchema.parse(
      chainWith([
        {
          name: "url",
          extractor: "url",
          ask: "¿URL?",
          retry: "No veo una URL",
          optional: true,
        },
      ]),
    );

    expect(result.requires[0]).toMatchObject({
      retry: "No veo una URL",
      optional: true,
    });
  });

  it("rechaza nombres repetidos", () => {
    const result = ChainDefinitionSchema.safeParse(
      chainWith([
        { name: "url", extractor: "url", ask: "¿URL?" },
        { name: "url", extractor: "text", ask: "¿Otra?" },
      ]),
    );

    expect(result.success).toBe(false);
  });

  it("rechaza un setup no vacío porque el DDL ya no se ejecuta", () => {
    const result = ChainDefinitionSchema.safeParse({
      ...chainWith([]),
      setup: ["CREATE TABLE IF NOT EXISTS ejemplo (id INTEGER)"],
    });

    expect(result.success).toBe(false);
  });

  it("rechaza un $requires que no está declarado", () => {
    const result = ChainDefinitionSchema.safeParse(
      chainWith([{ name: "url", extractor: "url", ask: "¿URL?" }], {
        destino: "$requires.texto",
      }),
    );

    expect(result.success).toBe(false);
  });
});

describe("ChainDefinitionSchema guardas y vistas", () => {
  it("acepta avoidTerms y un tipo de vista", () => {
    const result = ChainDefinitionSchema.parse({
      ...chainWith([]),
      avoidTerms: ["aprobad", "pendient"],
      view: "card",
    });

    expect(result.avoidTerms).toEqual(["aprobad", "pendient"]);
    expect(result.view).toBe("card");
  });

  it("rechaza un tipo de vista desconocido", () => {
    const result = ChainDefinitionSchema.safeParse({
      ...chainWith([]),
      view: "chart",
    });

    expect(result.success).toBe(false);
  });
});
