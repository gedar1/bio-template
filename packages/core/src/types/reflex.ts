/** Un paso de ejecución en la secuencia: mutación o tool call. */
export interface ReflexStep {
  /** "mutate:sensory" | "scrape_url" | "db_insert" | etc. */
  action: string;
  /** Parámetros opcionales que ayudan al LLM a adaptar el reflex. */
  paramKeys?: string[];
  /** Declarative output chaining: which arg key of the NEXT step receives this step's output. */
  chainOutputTo?: string;
}

/** Un reflejo guardado: secuencia de herramientas de una tarea exitosa. */
export interface ReflexRecord {
  id: number;
  /** Resumen de la tarea original (primeras 200 chars del input). */
  taskSummary: string;
  /** Secuencia canónica: "mutate:sensory->scrape_url->mutate:memory->db_insert". */
  sequence: string;
  /** Pasos deserializados. */
  steps: ReflexStep[];
  /** Número de veces que se registró la secuencia (historial, no decide nada). */
  successCount: number;
  /** Número de veces que falló al reutilizarse. */
  failureCount: number;
  /** Timestamp del último uso. */
  lastUsed: number;
  /** Schema versions at creation time (null for legacy reflexes). */
  schemaVersions: Record<string, string> | null;
  /** Similitud con el input actual (solo en resultados de búsqueda). */
  similarity?: number;
  /** Puntaje compuesto (solo en resultados de búsqueda). */
  compositeScore?: number;
}

/** Sugerencia de cadena para un input. */
export interface ReflexMatch {
  record: ReflexRecord;
  /** Confianza de la sugerencia (0-1). */
  similarity: number;
  /** Puntaje compuesto. */
  compositeScore: number;
  /** Modo recomendado. Solo "hint": la sugerencia la usa el orquestador. */
  mode: "reflex" | "hint" | "none";
  /** If degraded, the reason. */
  degradationReason?:
    | "missing_params"
    | "schema_mismatch"
    | "execution_failure";
}
