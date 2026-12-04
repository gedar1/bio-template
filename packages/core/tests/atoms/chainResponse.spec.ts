import { describe, expect, it } from "vitest";
import { extractToolText } from "../../src/atoms/chainResponse.js";

describe("extractToolText", () => {
  it("devuelve un texto directo no vacío", () => {
    expect(extractToolText("resultado")).toBe("resultado");
  });

  it("extrae y une los bloques de texto de una respuesta MCP", () => {
    const output = {
      content: [
        { type: "text", text: "primera línea" },
        { type: "image", data: "..." },
        { type: "text", text: "segunda línea" },
      ],
    };

    expect(extractToolText(output)).toBe("primera línea\nsegunda línea");
  });

  it("devuelve null cuando no hay texto utilizable", () => {
    expect(extractToolText("")).toBeNull();
    expect(extractToolText("   ")).toBeNull();
    expect(extractToolText(null)).toBeNull();
    expect(extractToolText({ content: [] })).toBeNull();
    expect(
      extractToolText({ content: [{ type: "image", data: "..." }] }),
    ).toBeNull();
  });
});
