/**
 * Catálogo de herramientas que Jev recibe como criterios para elegir la cadena.
 *
 * `tools.json` aporta las descripciones y los registries aportan la célula.
 * Las herramientas de dominio pueden tener un catálogo propio en una vertical;
 * este módulo solo valida y filtra las entradas presentes en este catálogo.
 */

import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

interface RegistryCell {
  readonly type: string;
  readonly tools?: readonly string[];
}

interface RegistryFile {
  readonly cells?: readonly RegistryCell[];
}

export interface ToolCatalogEntry {
  readonly name: string;
  readonly description: string;
  readonly cell: string;
}

export interface ToolCatalogIssue {
  readonly tool: string;
  readonly reason: "empty_name" | "empty_description" | "missing_cell";
}

const toolDescriptions = require("./tools.json") as Readonly<
  Record<string, string>
>;
const registryFiles = [
  require("./registry.json"),
  require("./domain-registry.json"),
] as RegistryFile[];

/** Mapa herramienta → tipos de célula que la declaran. */
function buildToolCells(): Map<string, Set<string>> {
  const toolCells = new Map<string, Set<string>>();
  for (const file of registryFiles) {
    for (const cell of file.cells ?? []) {
      for (const tool of cell.tools ?? []) {
        const cells = toolCells.get(tool) ?? new Set<string>();
        cells.add(cell.type);
        toolCells.set(tool, cells);
      }
    }
  }
  return toolCells;
}

const TOOL_CELLS = buildToolCells();

export function buildToolCatalogEntries(
  allowedCells: readonly string[],
): ToolCatalogEntry[] {
  const allowed = new Set(allowedCells);
  const entries: ToolCatalogEntry[] = [];
  for (const [name, description] of Object.entries(toolDescriptions)) {
    const cells = TOOL_CELLS.get(name);
    const cell = [...(cells ?? [])].find((candidate) => allowed.has(candidate));
    if (cell) entries.push({ name, description, cell });
  }
  return entries;
}

/** Valida el contrato mínimo de las entradas que pueden llegar a Jev. */
export function validateToolCatalog(
  entries: readonly ToolCatalogEntry[],
): ToolCatalogIssue[] {
  const issues: ToolCatalogIssue[] = [];
  const names = new Set<string>();
  for (const entry of entries) {
    if (!entry.name.trim() || names.has(entry.name)) {
      issues.push({ tool: entry.name, reason: "empty_name" });
    }
    if (!entry.description.trim()) {
      issues.push({ tool: entry.name, reason: "empty_description" });
    }
    if (!entry.cell.trim()) {
      issues.push({ tool: entry.name, reason: "missing_cell" });
    }
    names.add(entry.name);
  }
  return issues;
}

/**
 * Devuelve las entradas de tools.json en el formato histórico nombre → descripción.
 * Se conserva para no cambiar el contrato de Jev ni de las estrategias existentes.
 */
export function buildJevToolCatalog(
  allowedCells: readonly string[],
): Record<string, string> {
  return Object.fromEntries(
    buildToolCatalogEntries(allowedCells).map(({ name, description }) => [
      name,
      description,
    ]),
  );
}
