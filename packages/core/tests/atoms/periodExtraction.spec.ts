import { describe, expect, it } from "vitest";
import { extractPeriod } from "../../src/atoms/periodExtraction.js";

describe("extractPeriod", () => {
  const now = new Date("2026-05-15T12:00:00.000Z");

  it("extrae meses y trimestres canónicos", () => {
    expect(extractPeriod("consulta 2026-03", now)).toBe("2026-03");
    expect(extractPeriod("consulta 03/2026", now)).toBe("2026-03");
    expect(extractPeriod("consulta 2026-T2", now)).toBe("2026-T2");
    expect(extractPeriod("consulta Q2 2026", now)).toBe("2026-T2");
  });

  it("resuelve referencias relativas con now inyectado", () => {
    expect(extractPeriod("total this month", now)).toBe("2026-05");
    expect(extractPeriod("total current quarter", now)).toBe("2026-T2");
  });

  it("rechaza ausencia o ambigüedad", () => {
    expect(extractPeriod("consulta de gastos", now)).toBeNull();
    expect(extractPeriod("compara 2026-03 con 2026-04", now)).toBeNull();
  });
});
