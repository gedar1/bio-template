import { extractPeriod } from "./periodExtraction.js";

export interface TemporalToolIssue {
  readonly argument: "year" | "period" | "periodo";
  readonly message: string;
}

function explicitYears(text: string): string[] {
  return [
    ...new Set([...text.matchAll(/\b(20\d{2})\b/g)].map((match) => match[1])),
  ];
}

/**
 * Verifica que los argumentos temporales de una herramienta estén respaldados
 * por el mensaje actual. No decide si una herramienta es correcta: solo evita
 * ejecutar con un año o periodo que el modelo haya inventado.
 */
export function findTemporalToolIssue(
  args: Readonly<Record<string, unknown>>,
  userInput: string,
  now: Date = new Date(),
): TemporalToolIssue | null {
  const year = args.year;
  if (typeof year === "string" || typeof year === "number") {
    const expected = String(year);
    const years = explicitYears(userInput);
    if (years.length !== 1 || years[0] !== expected) {
      return {
        argument: "year",
        message: `Indica explícitamente el año de la consulta, por ejemplo ${now.getFullYear()}.`,
      };
    }
  }

  for (const argument of ["period", "periodo"] as const) {
    const value = args[argument];
    if (typeof value !== "string") continue;
    if (extractPeriod(userInput, now) !== value) {
      return {
        argument,
        message:
          "Indica explícitamente el periodo como AAAA-MM o AAAA-Tn.",
      };
    }
  }

  return null;
}
