import { describe, expect, it } from "vitest";
import { checkTenantScope, singleTenantScope } from "../../src/atoms/tenantScope.js";

describe("tenantScope", () => {
  it("permite el tenant único autorizado", () => {
    expect(checkTenantScope(singleTenantScope("tenant-a"), "tenant-a")).toEqual({
      ok: true,
    });
  });

  it("rechaza un tenant fuera de un conjunto", () => {
    expect(
      checkTenantScope(
        { mode: "set", tenantIds: ["tenant-a", "tenant-b"] },
        "tenant-c",
      ),
    ).toEqual({ ok: false, reason: "outside_scope" });
  });

  it("permite cualquier tenant solo con un scope all válido", () => {
    expect(checkTenantScope({ mode: "all", tenantIds: [] }, "tenant-c")).toEqual({
      ok: true,
    });
    expect(
      checkTenantScope({ mode: "all", tenantIds: ["tenant-a"] }, "tenant-c"),
    ).toEqual({ ok: false, reason: "invalid_scope" });
  });

  it("rechaza identificadores vacíos", () => {
    expect(checkTenantScope(singleTenantScope("tenant-a"), "  ")).toEqual({
      ok: false,
      reason: "empty_tenant",
    });
  });
});
