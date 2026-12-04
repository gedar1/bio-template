import { describe, expect, it } from "vitest";
import { mentionsAny } from "../../src/atoms/chainExtraction.js";

describe("guarda de cadenas por términos", () => {
  it("detecta términos sin distinguir mayúsculas ni acentos", () => {
    expect(mentionsAny("Necesito ACCION inmediata", ["acción"])).toBe(true);
    expect(mentionsAny("esto es URGENTE", ["urgente"])).toBe(true);
  });

  it("no bloquea un mensaje sin los términos", () => {
    expect(mentionsAny("un mensaje normal", ["urgente"])).toBe(false);
    expect(mentionsAny("cualquier mensaje", [])).toBe(false);
  });
});
