import { afterEach, describe, expect, it, vi } from "vitest";
import { TenantManager } from "../../src/server/TenantManager.js";
import { UnifiedCortex } from "../../src/system/implementations/UnifiedCortex.js";
import { registerDomainProfile } from "../../src/config/profileRegistry.js";
import { sessionKey } from "../../src/atoms/chatProfiles.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("sesiones por tenant y perfil", () => {
  it("sessionKey separa el perfil y deja la sesión por defecto con la clave del tenant", () => {
    expect(sessionKey("t1")).toBe("t1");
    expect(sessionKey("t1", "perfil-a")).toBe("t1::perfil-a");
  });

  it("dos perfiles del mismo tenant tienen sesiones e historiales separados", async () => {
    vi.spyOn(UnifiedCortex.prototype, "init").mockResolvedValue(undefined);
    registerDomainProfile("test-perfil-a", {
      allowedCells: ["memory"],
      agentFile: "config/domain-agent.md",
    });
    registerDomainProfile("test-perfil-b", {
      allowedCells: ["memory"],
      agentFile: "config/domain-agent.md",
    });

    const manager = new TenantManager({ maxTenants: 10 });
    const a = await manager.getTenant("tenant-x", "test-perfil-a");
    const b = await manager.getTenant("tenant-x", "test-perfil-b");
    const porDefecto = await manager.getTenant("tenant-x");

    expect(a).not.toBe(b);
    expect(a).not.toBe(porDefecto);
    expect(b).not.toBe(porDefecto);
    expect(a.profile).toBe("test-perfil-a");
    expect(b.profile).toBe("test-perfil-b");

    // Pedir de nuevo el mismo perfil devuelve la misma sesión.
    expect(await manager.getTenant("tenant-x", "test-perfil-a")).toBe(a);
  });

  it("un perfil no registrado cae en la sesión por defecto", async () => {
    vi.spyOn(UnifiedCortex.prototype, "init").mockResolvedValue(undefined);
    const manager = new TenantManager({ maxTenants: 10 });
    const porDefecto = await manager.getTenant("tenant-y");

    expect(await manager.getTenant("tenant-y", "perfil-inexistente")).toBe(
      porDefecto,
    );
  });

  it("eliminar un tenant elimina también sus sesiones de perfil", async () => {
    vi.spyOn(UnifiedCortex.prototype, "init").mockResolvedValue(undefined);
    registerDomainProfile("test-perfil-a", {
      allowedCells: ["memory"],
      agentFile: "config/domain-agent.md",
    });
    const manager = new TenantManager({ maxTenants: 10 });
    await manager.getTenant("tenant-z");
    await manager.getTenant("tenant-z", "test-perfil-a");

    expect(await manager.removeTenant("tenant-z")).toBe(true);
    expect(manager.listTenants()).toHaveLength(0);
  });
});
