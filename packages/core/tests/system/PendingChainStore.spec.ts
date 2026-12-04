import { describe, expect, it } from "vitest";
import { DefaultPendingChainStore } from "../../src/system/strategies/DefaultPendingChainStore.js";

describe("DefaultPendingChainStore", () => {
  it("usa el estado inicial cuando solo se indica la cadena", () => {
    const store = new DefaultPendingChainStore();

    store.set("sesion", "cadena");

    expect(store.get("sesion")).toMatchObject({
      chainId: "cadena",
      attempts: 0,
      values: {},
      missing: null,
    });
  });

  it("guarda valores, dato faltante e intentos", () => {
    const store = new DefaultPendingChainStore();

    store.set("sesion", "cadena", {
      values: { texto: "contenido" },
      missing: "url",
      attempts: 1,
    });

    expect(store.get("sesion")).toMatchObject({
      chainId: "cadena",
      values: { texto: "contenido" },
      missing: "url",
      attempts: 1,
    });
  });

  it("elimina la pendiente al limpiar la sesión", () => {
    const store = new DefaultPendingChainStore();
    store.set("sesion", "cadena");

    store.clear("sesion");

    expect(store.get("sesion")).toBeNull();
  });

  it("expira la pendiente", () => {
    let now = 0;
    const store = new DefaultPendingChainStore(100, () => now);
    store.set("sesion", "cadena");

    now = 101;

    expect(store.get("sesion")).toBeNull();
  });
});
