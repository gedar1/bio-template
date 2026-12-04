/**
 * Barrel export de átomos (funciones puras).
 * Los adaptadores con I/O o clientes externos viven en `infrastructure/`.
 */
export { cleanSchemaForLLM, deduplicateTools } from "./schema.js";
export {
  formatToolsForAnthropic,
  formatToolsForGemini,
  formatToolsForOpenAI,
} from "./toolFormat.js";
export { resolveTools, resolveAllTools } from "./registry.js";
export type { CellTypeDefinition } from "./registry.js";
export type { JSONSchemaObject, LLMTool } from "../types/llm.js";
export { normalizeSequence } from "./sequence.js";
export { summarizeToolResult } from "./toolResultFormatter.js";
export { getModuleDir, getProjectRoot } from "./paths.js";
