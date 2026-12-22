import { z } from "zod";

const ToolResultColumnSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  format: z.enum(["text", "number", "date", "cents"]).optional(),
});

const ToolResultPointSchema = z.object({
  label: z.string().min(1),
  value: z.union([z.string(), z.number()]),
});

const ToolResultViewSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("table"),
    title: z.string().optional(),
    columns: z.array(ToolResultColumnSchema).min(1),
    rows: z.array(z.record(z.unknown())),
  }),
  z.object({
    kind: z.literal("card"),
    title: z.string().optional(),
    items: z.array(
      z.object({
        label: z.string().min(1),
        value: z.union([z.string(), z.number()]),
      }),
    ).min(1),
  }),
  z.object({
    kind: z.literal("series"),
    title: z.string().optional(),
    points: z.array(ToolResultPointSchema).min(1),
  }),
  z.object({
    kind: z.literal("chart"),
    chart: z.enum(["bar", "line", "pie"]),
    title: z.string().optional(),
    points: z.array(ToolResultPointSchema).min(1),
  }),
]);

export const StructuredToolResultSchema = z.object({
  text: z.string().optional(),
  view: ToolResultViewSchema.optional(),
}).refine((result) => result.text !== undefined || result.view !== undefined, {
  message: "Un resultado estructurado requiere text o view",
});

export type ToolResultColumn = z.infer<typeof ToolResultColumnSchema>;
export type ToolResultPoint = z.infer<typeof ToolResultPointSchema>;
export type ToolResultView = z.infer<typeof ToolResultViewSchema>;
export type StructuredToolResult = z.infer<typeof StructuredToolResultSchema>;

/** Valida un resultado opcional sin romper el flujo textual existente. */
export function normalizeStructuredToolResult(
  value: unknown,
): StructuredToolResult | null {
  const parsed = StructuredToolResultSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** Acepta un envelope JSON producido por una herramienta o null si es texto normal. */
export function parseStructuredToolResult(
  raw: string,
): StructuredToolResult | null {
  try {
    return normalizeStructuredToolResult(JSON.parse(raw));
  } catch {
    return null;
  }
}
