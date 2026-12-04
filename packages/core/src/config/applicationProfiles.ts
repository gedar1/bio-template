import { DOMAIN_PROFILE_ID, domainProfile } from "./domain-profile.js";
import { registerDomainProfile, setDefaultProfile } from "./profileRegistry.js";

/**
 * Registra los perfiles de la aplicación antes de crear sesiones.
 * Una vertical puede añadir aquí sus perfiles además del perfil por defecto.
 */
export function registerApplicationProfiles(): void {
  registerDomainProfile(DOMAIN_PROFILE_ID, domainProfile);
  setDefaultProfile(DOMAIN_PROFILE_ID);
}
