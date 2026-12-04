# START HERE — Cómo crear un caso de uso con BioCore

Este checkout mínimo coloca la extensión de dominio dentro de `packages/core/src`. Antes de modificar código, revisa el steering kit de `.kiro/steering/`; las guías de creación son manuales y están basadas en las rutas reales del template.

## 1. Verifica el contrato

```bash
pnpm install
pnpm run validate-template
```

El validador comprueba solo archivos estructurales, JSON y configuración mínima. También exige el composition root y el entrypoint MCP del template. No requiere `.env`, credenciales, bases SQLite, `data/`, `dist/` ni datos de negocio.

## 2. Conoce el layout

```
packages/core/src/
├── atoms/                    ← funciones puras del motor
├── infrastructure/
│   └── jev/                  ← adaptadores Jev (red, cliente, logging)
├── types/                    ← contratos compartidos de LLM y reflexes
├── cells/                    ← CellServer y adaptadores MCP
├── config/
│   ├── registry.json         ← registry del motor (no reemplazar)
│   ├── tools.json            ← descripciones de tools del motor
│   ├── domain-registry.json  ← tipos/tools de tu dominio (editar)
│   ├── domain-tools.json     ← descripciones de tools del dominio (editar)
│   ├── domain-profile.ts     ← perfil activo (editar)
│   ├── domain-agent.md       ← prompt del dominio (editar si existe)
│   ├── applicationProfiles.ts ← registra el perfil y el default
│   └── profileRegistry.ts    ← almacén genérico de perfiles
├── molecules/
│   └── ExampleMolecule.ts    ← punto de partida del dominio (editar o renombrar)
├── organisms/, server/, system/ ← motor (no modificar sin necesidad)
├── domain-seed.ts            ← semillas del dominio, si el checkout las usa
├── application-cell.ts       ← entrypoint MCP que importa la composición
```

No crees `packages/domain` solo porque aparezca en documentación antigua: este template real usa `packages/core/src`.

## 3. Define tu molécula

Copia o renombra `molecules/ExampleMolecule.ts` y conserva el contrato `IMolecule`: `name`, `version`, `initialize()` y `dispose()`. Inicializa recursos en `initialize()`, libéralos en `dispose()` y no dependas de otra molécula. Cada método público que expongas debe registrarse como herramienta MCP.

Invoca `.kiro/steering/biocore-create-molecule.md` para el procedimiento completo y `.kiro/steering/biocore-boundaries.md` para comprobar que la lógica quedó en la capa correcta.

## 4. Define registry y perfil

Edita `config/domain-registry.json` para declarar el tipo de célula y sus tools. Los nombres deben coincidir con los handlers registrados en `CellServer`. Edita `config/domain-profile.ts` para incluir únicamente las células permitidas y el `agentFile` del dominio. El `type`, los nombres de tools y `allowedCells` deben describir la misma capacidad.

Describe las tools de dominio en `config/domain-tools.json`; `tools.json` queda para el motor. El catálogo de Jev une ambos archivos y rechaza nombres repetidos. `applicationProfiles.ts` registra el perfil de dominio y fija el default; `profileRegistry.ts` es un almacén genérico que arranca vacío y no importa el dominio.

No sustituyas `config/registry.json` del motor durante la personalización. Si una integración requiere tocar `CellServer`, sigue `biocore-create-cell.md` y mantén allí solo orquestación MCP.

## 5. Registra la cell sin modificar el core

`config/applicationComposition.ts` es el composition root de ejemplo. Combina los registries, crea `ExampleMolecule` con el `tenantDbPath` del contexto y registra las tools MCP con Zod. Para agregar una capacidad vertical, añade una entrada a `domain-registry.json` y un `CellRegistration` con `factory` y `registerTools`; no edites un `switch` de `CellServer`.

El proceso hijo MCP no recibe funciones serializadas. `application-cell.ts` importa la composición dentro del proceso y llama a `runCellServer()`. Configura `BIOCORE_CELL_SERVER_PATH` con la ruta absoluta al `packages/core/dist/application-cell.js` cuando un organismo deba iniciar la cell de la aplicación.

## 6. Escribe el agente de dominio

El archivo indicado por `agentFile` debe explicar el rol, vocabulario, flujos y reglas destructivas de tu caso de uso. No pongas secretos ni datos reales en steering, prompts, fixtures o documentación.

Si el layout incluye un seed de dominio, define frases cortas y flujos de una sola intención. Activa únicamente las células necesarias (`memory`, `http`, `communication`, `filesystem`, etc.). Las moléculas genéricas del motor siguen siendo reutilizables y no deben copiar lógica entre sí.

El merge de registry es parte del arranque: valida ambos JSON, conserva el `registry.json` core y agrega las entradas de `domain-registry.json`; los tipos duplicados se rechazan. Si una herramienta de dominio no aparece después de mutar, verifica el entrypoint MCP compilado:

```env
TENANT_PROFILE=domain
BIOCORE_CELL_SERVER_PATH=C:/ruta/a/tu-proyecto/packages/core/dist/application-cell.js
DATABASE_DIR=./data
```

`application-cell.js` importa `createApplicationComposition()` y registra los handlers MCP del dominio. El fallback `cells/CellServer.js` solo conoce las moléculas genéricas y no puede registrar esos handlers. Las BDs de negocio deben quedar aisladas en `DATABASE_DIR/tenants/{tenantId}.db`; no copies `data/`, `*.db` ni `.env` al template.

## 7. Arranque y sesiones

`applicationProfiles.ts` registra el perfil de dominio y fija el default antes de crear sesiones. `profileRegistry.ts` no precarga ningún perfil.

`atoms/startupGuard.ts` valida dos condiciones de arranque:

- `DEPLOYMENT_MODE=studio` exige `API_SECRET`. Para desarrollo local sin autenticación hay que optar explícitamente con `ALLOW_OPEN_API=true`.
- `TENANT_PROFILE` es obligatorio y debe estar registrado.

`atoms/chatProfiles.ts` define la clave de sesión. La sesión por defecto usa `tenantId`; una sesión con perfil usa `tenantId::perfil`. El perfil lo decide el servidor, nunca el cuerpo del chat. `TenantManager` aísla historial y células por esa clave, y `removeTenant`/`markForReload` afectan todas las sesiones del tenant.

La selección de cadenas no usa vectores: Jev elige sobre `tools.json` y `domain-tools.json`, filtrados por las células permitidas. `ReflexMolecule` solo guarda el historial de cadenas. El DDL de negocio se crea en el aprovisionamiento; una cadena con `setup` no vacío se rechaza al cargar el perfil.

Usa Vitest y recursos temporales para moléculas. Comprueba `name`/`version`, ejecuta `initialize()` y libera siempre con `dispose()`. No uses APIs externas ni credenciales reales en tests.

```bash
pnpm run validate-template
pnpm test
pnpm run build:ts
```

Para cambios de comportamiento del motor, consulta también `.kiro/steering/biocore-testing-validation.md` y ejecuta la verificación completa desde `bio-core`.

## 8. Sincronización con bio-core

No edites manualmente el motor para resolver una diferencia permanente. Desde `bio-core`, la fuente de verdad:

```bash
pnpm run sync-template
```

El script resuelve `BIO_TEMPLATE_PATH` o `../bio-template`. Copia archivos normales, no symlinks, conserva `domain-*`, `ExampleMolecule.ts` y cualquier archivo de `.kiro/steering` o `.kiro/hooks` cuyo nombre comience por `template-`. También sincroniza el validador en `scripts/`.

## Checklist

```
□ pnpm run validate-template pasa
□ Personalicé ExampleMolecule.ts o creé una molécula con IMolecule
□ Actualicé domain-registry.json, domain-tools.json y domain-profile.ts
□ applicationProfiles.ts registra el perfil y fija el default
□ El agentFile existe y no contiene secretos
□ Registré las tools en applicationComposition.ts y no en un switch de CellServer
□ Añadí tests sin APIs externas, .env, BDs ni datos reales
□ pnpm test y pnpm run build:ts pasan
□ La sincronización se ejecuta desde bio-core y conserva template-*
```
