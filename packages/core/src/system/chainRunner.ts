/**
 * Ejecuta los pasos de una cadena declarada por el perfil.
 *
 * El runner no conoce el cortex ni los organismos. Recibe un puerto con las tres
 * operaciones que necesita, y así puede probarse con un puerto falso.
 */

import type { ChainDefinition } from "../config/chainSchema.js";
import { resolveArgs } from "../atoms/chainSpec.js";

export interface ChainPort {
  /** Cambia la célula activa al tipo indicado. */
  mutate(cellType: string): Promise<void>;
  /** Ejecuta una herramienta de la célula activa y devuelve su salida. */
  callTool(name: string, args: Record<string, unknown>): Promise<unknown>;
}

/**
 * Ejecuta la cadena. Lanza un error si un paso falla o si falta un dato requerido.
 * Devuelve la salida del último paso.
 */
export async function runChain(
  chain: ChainDefinition,
  values: Readonly<Record<string, string | undefined>>,
  port: ChainPort,
): Promise<unknown> {
  let previous: unknown = undefined;
  for (const step of chain.steps) {
    await port.mutate(step.cell);
    const resolved = resolveArgs(step.args, values, previous);
    if (!resolved.ok) {
      throw new Error(`falta el dato "${resolved.missing}" para ${step.tool}`);
    }
    previous = await port.callTool(
      step.tool,
      resolved.value as Record<string, unknown>,
    );
  }
  return previous;
}
