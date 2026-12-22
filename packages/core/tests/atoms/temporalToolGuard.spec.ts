import { describe, expect, it } from "vitest";
import { findTemporalToolIssue } from "../../src/atoms/temporalToolGuard.js";

describe("findTemporalToolIssue", () => {
  const now = new Date("2026-05-15T12:00:00.000Z");

  it("acepta un periodo respaldado por el mensaje", () => {
    expect(
      findTemporalToolIssue({ period: "2026-03" }, "gastos de 03/2026", now),
    ).toBeNull();
  });

  it("rechaza un periodo inventado por el modelo", () => {
    const issue = findTemporalToolIssue(
      { period: "2026-03" },
      "gastos del periodo solicitado",
      now,
    );

    expect(issue).toMatchObject({ argument: "period" });
  });

  it("rechaza un año que no aparece en el mensaje", () => {
    const issue = findTemporalToolIssue(
      { year: "2025" },
      "gastos del año actual",
      now,
    );

    expect(issue).toMatchObject({ argument: "year" });
  });

  it("acepta un periodo relativo respaldado por now", () => {
    expect(
      findTemporalToolIssue(
        { periodo: "2026-T2" },
        "gastos del current quarter",
        now,
      ),
    ).toBeNull();
  });
});
