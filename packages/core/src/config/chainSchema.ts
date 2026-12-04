/**
 * Esquema de las cadenas declaradas por un perfil de dominio.
 *
 * Una cadena es una secuencia de pasos (célula + herramienta) que el motor ejecuta
 * sin LLM cuando Jev la sugiere y sus células están permitidas en el perfil.
 *
 * Argumentos de cada paso (strings con prefijo `$`):
 *   "$requires.<nombre>"  valor extraído del mensaje del usuario (ver `requires`)
 *   "$previous"           salida del paso anterior
 *   "$now"                fecha y hora actual en ISO 8601
 *   cualquier otro valor  literal
 *
 * Limitaciones deliberadas de esta versión:
 *   - `requires` admite hasta 3 datos. Se piden en orden; un dato `optional` que no llega
 *     se omite sin preguntar, y el paso se ejecuta sin ese argumento.
 */

import { z } from "zod";

/** Extractores de datos del mensaje. Los implementa el motor en `atoms/chainSpec.ts`. */
export const EXTRACTOR_NAMES = ["url", "text"] as const;
export type ExtractorName = (typeof EXTRACTOR_NAMES)[number];

export const ChainStepSchema = z.object({
  cell: z.string().min(1),
  tool: z.string().min(1),
  args: z.record(z.unknown()).default({}),
});

export const ChainRequirementSchema = z.object({
  name: z.string().regex(/^[a-z_]+$/, "name: solo minúsculas y guion bajo"),
  extractor: z.enum(EXTRACTOR_NAMES),
  /** Pregunta que se hace al usuario cuando el mensaje no trae el dato. */
  ask: z.string().min(1),
  /**
   * Mensaje cuando la respuesta a `ask` no sirve. Si está, la consulta sigue
   * pendiente y se repite. Si no, la consulta se descarta.
   */
  retry: z.string().min(1).optional(),
  /** Si es true y el mensaje no trae el dato, no se pregunta: el paso se ejecuta sin él. */
  optional: z.boolean().optional(),
});

/** Nombres de `$requires.<nombre>` usados en los argumentos de un paso, a cualquier profundidad. */
function requiresReferences(value: unknown): string[] {
  if (typeof value === "string") {
    return value.startsWith("$requires.")
      ? [value.slice("$requires.".length)]
      : [];
  }
  if (Array.isArray(value)) return value.flatMap(requiresReferences);
  if (value !== null && typeof value === "object") {
    return Object.values(value).flatMap(requiresReferences);
  }
  return [];
}

export const ChainDefinitionSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/, "id: minúsculas, números y guion"),
    /** "tool": la respuesta es el texto que devuelve la última herramienta, sin el modelo. */
    respond: z.enum(["tool"]).optional(),
    description: z.string().min(1),
    requires: z.array(ChainRequirementSchema).max(3).default([]),
    steps: z.array(ChainStepSchema).min(1),
    /**
     * @deprecated El DDL ya no se ejecuta en runtime. Se conserva solo para que
     * una configuración antigua con sentencias falle con un mensaje claro.
     */
    setup: z.array(z.string().min(1)).optional(),
    /**
     * Tipo de vista que la cadena declara. Si la herramienta produce otro tipo, la vista se descarta.
     * Sin declarar, cualquier vista de herramienta sirve.
     */
    view: z.enum(["table", "card", "alert"]).optional(),
    /**
     * Términos que anulan la cadena. Si el mensaje los menciona, la pregunta va al modelo.
     * Sirve para preguntas con filtro (un estado), que la cadena no puede resolver sin el dato.
     */
    avoidTerms: z.array(z.string().min(1)).optional(),
    /** Respuesta al usuario cuando la cadena termina bien. */
    done: z.string().min(1).default("Cadena completada."),
  })
  .superRefine((chain, ctx) => {
    if (chain.setup && chain.setup.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "setup ya no se ejecuta en runtime; mueve el DDL al aprovisionamiento del tenant",
        path: ["setup"],
      });
    }
    const names = chain.requires.map((requirement) => requirement.name);
    if (new Set(names).size !== names.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "requires: hay nombres repetidos",
        path: ["requires"],
      });
    }
    const declared = new Set(names);
    for (const step of chain.steps) {
      for (const ref of requiresReferences(step.args)) {
        if (!declared.has(ref)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `steps: $requires.${ref} no está declarado en requires`,
            path: ["steps"],
          });
        }
      }
    }
  });

export type ChainStep = z.infer<typeof ChainStepSchema>;
export type ChainRequirement = z.infer<typeof ChainRequirementSchema>;
export type ChainDefinition = z.infer<typeof ChainDefinitionSchema>;
