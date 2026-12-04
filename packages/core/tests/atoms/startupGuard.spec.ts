import { describe, expect, it } from "vitest";
import {
  openApiProblem,
  tenantProfileProblem,
} from "../../src/atoms/startupGuard.js";

describe("arranque con API abierta", () => {
  it("studio sin API_SECRET no arranca", () => {
    expect(
      openApiProblem({
        deploymentMode: "studio",
        authEnabled: false,
        allowOpenApi: false,
      }),
    ).toContain("requiere API_SECRET");
  });

  it("studio con API_SECRET arranca", () => {
    expect(
      openApiProblem({
        deploymentMode: "studio",
        authEnabled: true,
        allowOpenApi: false,
      }),
    ).toBeNull();
  });

  it("studio sin API_SECRET arranca solo con ALLOW_OPEN_API=true", () => {
    expect(
      openApiProblem({
        deploymentMode: "studio",
        authEnabled: false,
        allowOpenApi: true,
      }),
    ).toBeNull();
  });

  it("single no se afecta", () => {
    expect(
      openApiProblem({
        deploymentMode: "single",
        authEnabled: false,
        allowOpenApi: false,
      }),
    ).toBeNull();
  });
});

describe("perfil de arranque", () => {
  it("exige TENANT_PROFILE", () => {
    expect(tenantProfileProblem(undefined, ["domain"])).toContain(
      "obligatorio",
    );
  });

  it("rechaza un perfil no registrado", () => {
    expect(tenantProfileProblem("otro", ["domain"])).toContain(
      "no está registrado",
    );
  });

  it("acepta un perfil registrado", () => {
    expect(tenantProfileProblem("domain", ["domain"])).toBeNull();
  });
});
