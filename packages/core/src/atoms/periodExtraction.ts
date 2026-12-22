/**
 * Extrae periodos en un formato canónico sin depender de una vertical.
 *
 * Formatos explícitos:
 * - AAAA-MM, 01/AAAA
 * - AAAA-T1..AAAA-T4, T1 AAAA, Q1 AAAA
 *
 * También acepta "this month"/"current month" y "this quarter"/
 * "current quarter" como referencias relativas. La fecha se inyecta para
 * que el comportamiento sea determinista en las pruebas.
 */

export type PeriodValue = `${number}-${string}` | `${number}-T${1 | 2 | 3 | 4}`;

function monthValue(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

function quarterValue(year: number, quarter: number): string {
  return `${year}-T${quarter}`;
}

/**
 * Devuelve un único periodo canónico o null cuando no hay periodo o hay más de uno.
 */
export function extractPeriod(
  text: string,
  now: Date = new Date(),
): string | null {
  const normalized = text.trim().toLowerCase();
  const found = new Set<string>();
  const currentYear = now.getFullYear();

  for (const match of normalized.matchAll(
    /\b(20\d{2})-(0[1-9]|1[0-2])\b/g,
  )) {
    found.add(monthValue(Number(match[1]), Number(match[2])));
  }

  for (const match of normalized.matchAll(
    /\b(0?[1-9]|1[0-2])\/(20\d{2})\b/g,
  )) {
    found.add(monthValue(Number(match[2]), Number(match[1])));
  }

  for (const match of normalized.matchAll(/\b(20\d{2})-t([1-4])\b/g)) {
    found.add(quarterValue(Number(match[1]), Number(match[2])));
  }

  for (const match of normalized.matchAll(/\b(?:t|q)([1-4])\s+(20\d{2})\b/g)) {
    found.add(quarterValue(Number(match[2]), Number(match[1])));
  }

  if (/\b(this|current) month\b/.test(normalized)) {
    found.add(monthValue(currentYear, now.getMonth() + 1));
  }

  if (/\b(this|current) quarter\b/.test(normalized)) {
    found.add(quarterValue(currentYear, Math.floor(now.getMonth() / 3) + 1));
  }

  return found.size === 1 ? [...found][0] : null;
}
