export interface TenantScope {
  readonly mode: "single" | "set" | "all";
  readonly tenantIds: readonly string[];
}

export type TenantScopeCheck =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly reason: "empty_tenant" | "outside_scope" | "invalid_scope";
    };

export function singleTenantScope(tenantId: string): TenantScope {
  return { mode: "single", tenantIds: [tenantId] };
}

export function checkTenantScope(
  scope: TenantScope,
  requestedTenantId: string,
): TenantScopeCheck {
  if (!requestedTenantId.trim()) {
    return { ok: false, reason: "empty_tenant" };
  }

  if (scope.mode === "all") {
    return scope.tenantIds.length === 0
      ? { ok: true }
      : { ok: false, reason: "invalid_scope" };
  }

  if (scope.tenantIds.length === 0) {
    return { ok: false, reason: "invalid_scope" };
  }

  return scope.tenantIds.includes(requestedTenantId)
    ? { ok: true }
    : { ok: false, reason: "outside_scope" };
}
