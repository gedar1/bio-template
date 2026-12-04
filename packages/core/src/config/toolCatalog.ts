/**
 * Catálogo de herramientas que Jev recibe como criterios para elegir la cadena.
 *
 * Fuente de nombres y descripciones: config/tools.json y config/domain-tools.json.
 * Este módulo solo filtra esos archivos: deja las herramientas que pertenecen a
 * una célula permitida para el tenant. La pertenencia a célula sale de
 * registry.json y domain-registry.json (célula → herramientas).
 */

import { createRequire } from "node:module";
import { BioCoreError } from "../errors.js";

const require = createRequire(import.meta.url);

interface RegistryCell {
  readonly type: string;
  readonly tools?: readonly string[];
}

interface RegistryFile {
  readonly cells?: readonly RegistryCell[];
}

type ToolDescriptions = Readonly<Record<string, string>>;

/**
 * Une las descripciones de varios archivos. Un nombre repetido es un error de
 * configuración: dos archivos no pueden describir la misma herramienta.
 */
export function mergeToolDescriptions(
  sources: readonly ToolDescriptions[],
): Record<string, string> {
  const merged: Record<string, string> = {};
  for (const source of sources) {
    for (const [name, description] of Object.entries(source)) {
      if (Object.hasOwn(merged, name)) {
        throw new BioCoreError(
          `Herramienta descrita en dos archivos de tools: ${name}`,
          "TOOL_CONFIGURATION_ERROR",
          { tool: name },
        );
      }
      merged[name] = description;
    }
  }
  return merged;
}

/** Motor (`tools.json`) y producto (`domain-tools.json`). */
const toolDescriptions = mergeToolDescriptions([
  require("./tools.json") as ToolDescriptions,
  require("./domain-tools.json") as ToolDescriptions,
]);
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

/**
 * Devuelve las entradas de tools.json cuya célula está entre las permitidas.
 *
 * @param allowedCells - Tipos de célula permitidos para el tenant
 * @returns Mapa nombre → descripción para los criterios de Jev
 */
export function buildJevToolCatalog(
  allowedCells: readonly string[],
): Record<string, string> {
  const allowed = new Set(allowedCells);
  const catalog: Record<string, string> = {};
  for (const [name, description] of Object.entries(toolDescriptions)) {
    const cells = TOOL_CELLS.get(name);
    if (!cells) continue;
    if ([...cells].some((cell) => allowed.has(cell))) {
      catalog[name] = description;
    }
  }
  return catalog;
}
