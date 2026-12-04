import { z } from "zod";
import { ChainDefinitionSchema } from "./chainSchema.js";
import { BioCoreError } from "../errors.js";

const ProfileIdSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9-]+$/, "profileId must be alphanumeric with hyphens");

const ProfileConfigSchema = z
  .object({
    allowedCells: z
      .array(z.string())
      .min(1, "allowedCells must have at least 1 element"),
    agentFile: z.string().min(1, "agentFile must be a non-empty string"),
    description: z.string().max(256).optional(),
    chains: z.array(ChainDefinitionSchema).default([]),
  })
  .superRefine((profile, ctx) => {
    const cells = new Set(profile.allowedCells);
    const ids = new Set<string>();
    profile.chains.forEach((chain, index) => {
      if (ids.has(chain.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["chains", index, "id"],
          message: `id de cadena duplicado: ${chain.id}`,
        });
      }
      ids.add(chain.id);
      chain.steps.forEach((step, stepIndex) => {
        if (!cells.has(step.cell)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["chains", index, "steps", stepIndex, "cell"],
            message: `la célula "${step.cell}" no está en allowedCells`,
          });
        }
      });
    });
  });

export type ProfileConfig = z.infer<typeof ProfileConfigSchema>;

interface ProfileStore {
  profiles: Map<string, ProfileConfig>;
  defaultProfile: string;
}

/**
 * El motor no conoce perfiles concretos. La aplicación los registra al
 * arrancar mediante `registerApplicationProfiles()`.
 */
const store: ProfileStore = {
  profiles: new Map(),
  defaultProfile: "",
};

/**
 * Registra un perfil de dominio en el sistema.
 * Si el profileId ya existe, lo sobrescribe.
 * Lanza BioCoreError si los parámetros son inválidos.
 */
export function registerDomainProfile(
  profileId: string,
  profileConfig: unknown,
): void {
  const idResult = ProfileIdSchema.safeParse(profileId);
  if (!idResult.success) {
    throw new BioCoreError(
      `Invalid profileId: ${idResult.error.issues.map((i) => i.message).join(", ")}`,
      "VALIDATION_ERROR",
      { profileId },
    );
  }

  const configResult = ProfileConfigSchema.safeParse(profileConfig);
  if (!configResult.success) {
    throw new BioCoreError(
      `Invalid profileConfig: ${configResult.error.issues.map((i) => i.message).join(", ")}`,
      "VALIDATION_ERROR",
      { profileConfig },
    );
  }

  store.profiles.set(profileId, configResult.data);
}

/**
 * Fija el perfil por defecto de la aplicación.
 * Debe llamarse después de registrar ese perfil.
 */
export function setDefaultProfile(profileId: string): void {
  const idResult = ProfileIdSchema.safeParse(profileId);
  if (!idResult.success) {
    throw new BioCoreError(
      `Invalid profileId: ${idResult.error.issues.map((i) => i.message).join(", ")}`,
      "VALIDATION_ERROR",
      { profileId },
    );
  }
  if (!store.profiles.has(profileId)) {
    throw new BioCoreError(
      `Cannot set unregistered default profile: ${profileId}`,
      "VALIDATION_ERROR",
      { profileId },
    );
  }
  store.defaultProfile = profileId;
}

/**
 * Retorna todos los perfiles disponibles (core + registrados por domains).
 */
export function getAvailableProfiles(): Record<string, ProfileConfig> {
  return Object.fromEntries(store.profiles);
}

/**
 * Obtiene el perfil por defecto. Usado cuando no hay TENANT_PROFILE ni profileName explícito.
 * Devuelve cadena vacía hasta que la aplicación registre y fije su perfil.
 */
export function getDefaultProfile(): string {
  return store.defaultProfile;
}
