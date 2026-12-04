import { describe, expect, it } from "vitest";
import { ChainDefinitionSchema } from "../../src/config/chainSchema.js";

function chain(respond?: string): Record<string, unknown> {
  return {
    id: "consulta-prueba",
    description: "Cadena de prueba",
    requires: [],
    steps: [{ cell: "memory", tool: "db_find", args: {} }],
    setup: [],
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
