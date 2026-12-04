import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  systemOne: vi.fn(),
}));

vi.mock("@typesafe-ai/sdk", () => ({
  TypeSafeClient: class {
    systemOne = mocks.systemOne;
  },
  choice: (_question: string, criteria: unknown) => criteria,
  noul: () => ({}),
}));

import { jevEvaluateAll } from "../../../src/infrastructure/jev/reflexSelector.js";

describe("decisiones de jevEvaluateAll", () => {
  beforeEach(() => {
    mocks.systemOne.mockReset();
    vi.stubEnv("TYPESAFE_API_KEY", "test-key");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("devuelve null cuando el primer paso es 'ninguno'", async () => {
    mocks.systemOne.mockResolvedValueOnce({
      answers: {
        reflexes_anatomic: { choice: "ninguno", confidence: 0.95 },
        is_multi_step: { noul: 0.1 },
      },
    });

    const result = await jevEvaluateAll("hola", { saludar: "Saluda" });

    expect(result).toBeNull();
    expect(mocks.systemOne).toHaveBeenCalledTimes(1);
  });

  it("usa la confianza menor entre el primer y el segundo paso", async () => {
    mocks.systemOne
      .mockResolvedValueOnce({
        answers: {
          reflexes_anatomic: { choice: "scrape_url", confidence: 0.9 },
          is_multi_step: { noul: 0.9 },
        },
      })
      .mockResolvedValueOnce({
        answers: {
          next_step: { choice: "db_insert", confidence: 0.6 },
        },
      });

    const result = await jevEvaluateAll("scrapea y guarda", {
      scrape_url: "Extrae",
      db_insert: "Guarda",
    });

    expect(result?.record.sequence).toBe("scrape_url→db_insert");
    expect(result?.confidence).toBe(0.6);
  });
});
