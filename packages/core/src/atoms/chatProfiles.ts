/**
 * Clave de la sesión de un tenant y perfil. Sin perfil, es la sesión por defecto del tenant.
 *
 * La usa el servidor para que un mismo tenant pueda conversar con perfiles distintos sin
 * mezclar historial ni herramientas. El perfil lo decide el servidor, nunca el cuerpo del chat.
 */
export function sessionKey(tenantId: string, profile?: string): string {
  return profile ? `${tenantId}::${profile}` : tenantId;
}