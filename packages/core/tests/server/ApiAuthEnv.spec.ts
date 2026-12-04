import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("API_SECRET en tiempo de llamada", () => {
  it("isAuthEnabled refleja el valor actual de la variable", async () => {
    vi.stubEnv("API_SECRET", "");
    const { isAuthEnabled } = await import(
      "../../src/server/middleware/apiAuth.js"
    );
    expect(isAuthEnabled()).toBe(false);

    vi.stubEnv("API_SECRET", "clave-de-prueba");
    expect(isAuthEnabled()).toBe(true);
  });
});
