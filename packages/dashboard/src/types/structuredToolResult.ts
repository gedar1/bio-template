export interface ToolResultColumn {
  key: string;
  label: string;
  format?: "text" | "number" | "date" | "cents";
}

export interface ToolResultPoint {
  label: string;
  value: string | number;
}

export type ToolResultView =
  | {
      kind: "table";
      title?: string;
      columns: ToolResultColumn[];
      rows: Record<string, unknown>[];
    }
  | {
      kind: "card";
      title?: string;
      items: { label: string; value: string | number }[];
    }
  | {
      kind: "series";
      title?: string;
      points: ToolResultPoint[];
    }
  | {
      kind: "chart";
      chart: "bar" | "line" | "pie";
      title?: string;
      points: ToolResultPoint[];
    };

export interface StructuredToolResult {
  text?: string;
  view?: ToolResultView;
}

function isPoint(value: unknown): value is ToolResultPoint {
  if (typeof value !== "object" || value === null) return false;
  const point = value as Record<string, unknown>;
  return (
    typeof point.label === "string" &&
    (typeof point.value === "string" || typeof point.value === "number")
  );
}

export function parseStructuredToolResult(
  value: unknown,
): StructuredToolResult | null {
  if (typeof value !== "object" || value === null) return null;
  const result = value as Record<string, unknown>;
  const view = result.view;
  if (typeof view !== "object" || view === null) return null;
  const candidate = view as Record<string, unknown>;
  const kind = candidate.kind;

  if (kind === "card" && Array.isArray(candidate.items)) {
    const items = candidate.items.filter((item): item is { label: string; value: string | number } => {
      if (typeof item !== "object" || item === null) return false;
      const entry = item as Record<string, unknown>;
      return (
        typeof entry.label === "string" &&
        (typeof entry.value === "string" || typeof entry.value === "number")
      );
    });
    if (items.length === candidate.items.length && items.length > 0) {
      return {
        text: typeof result.text === "string" ? result.text : undefined,
        view: { kind, title: typeof candidate.title === "string" ? candidate.title : undefined, items },
      };
    }
  }

  if ((kind === "series" || kind === "chart") && Array.isArray(candidate.points)) {
    const points = candidate.points.filter(isPoint);
    const validChart = kind !== "chart" || ["bar", "line", "pie"].includes(String(candidate.chart));
    if (points.length === candidate.points.length && points.length > 0 && validChart) {
      return {
        text: typeof result.text === "string" ? result.text : undefined,
        view:
          kind === "chart"
            ? {
                kind,
                chart: candidate.chart as "bar" | "line" | "pie",
                title: typeof candidate.title === "string" ? candidate.title : undefined,
                points,
              }
            : {
                kind,
                title: typeof candidate.title === "string" ? candidate.title : undefined,
                points,
              },
      };
    }
  }

  if (kind === "table" && Array.isArray(candidate.columns) && Array.isArray(candidate.rows)) {
    const columns = candidate.columns.filter((column): column is ToolResultColumn => {
      if (typeof column !== "object" || column === null) return false;
      const entry = column as Record<string, unknown>;
      return typeof entry.key === "string" && typeof entry.label === "string";
    });
    if (columns.length === candidate.columns.length && columns.length > 0 && candidate.rows.every((row) => typeof row === "object" && row !== null)) {
      return {
        text: typeof result.text === "string" ? result.text : undefined,
        view: {
          kind,
          title: typeof candidate.title === "string" ? candidate.title : undefined,
          columns,
          rows: candidate.rows as Record<string, unknown>[],
        },
      };
    }
  }

  return null;
}
