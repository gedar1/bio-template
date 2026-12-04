/**
 * Compatibilidad: los contratos de LLM viven en `types/llm.ts` para que
 * atoms y proveedores no dependan de una ubicación concreta de system.
 */
export type {
  JSONValue,
  JSONObject,
  JSONSchemaType,
  JSONSchemaObject,
  LLMTool,
  LLMToolCall,
  LLMMessage,
  LLMRequest,
  NormalizedLLMRequest,
  LLMUsage,
  LLMFinishReason,
  LLMResponse,
  LLMStreamEvent,
  ProviderOptions,
  ProviderFactoryOptions,
} from "../../types/llm.js";
