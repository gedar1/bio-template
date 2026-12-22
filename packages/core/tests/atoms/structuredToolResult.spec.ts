import { describe, expect, it } from "vitest";
import {
  normalizeStructuredToolResult,
  parseStructuredToolResult,
} from "../../src/atoms/structuredToolResult.js";

describe("structuredToolResult", () => {
  it("acepta una tabla y una vista de gráfico", () => {
    expect(
      normalizeStructuredToolResult({
        text: "Resultados",
        view: {
          kind: "table",
          columns: [{ key: "name", label: "Nombre" }],
          rows: [{ name: "A" }],
        },
      }),
    ).not.toBeNull();

    expect(
      normalizeStructuredToolResult({
        view: {
          kind: "chart",
          chart: "bar",
          points: [{ label: "A", value: 10 }],
        },
      }),
    ).not.toBeNull();
  });

  it("rechaza una vista inválida o vacía", () => {
    expect(normalizeStructuredToolResult({ text: "solo texto" })).toMatchObject({
      text: "solo texto",
    });
    expect(normalizeStructuredToolResult({ view: { kind: "unknown" } })).toBeNull();
    expect(normalizeStructuredToolResult({})).toBeNull();
  });

  it("lee un envelope JSON", () => {
    expect(
      parseStructuredToolResult(
        JSON.stringify({
          text: "Total",
          view: {
            kind: "card",
            items: [{ label: "Total", value: 42 }],
          },
        }),
      ),
    ).not.toBeNull();
    expect(parseStructuredToolResult("texto normal")).toBeNull();
  });
});
