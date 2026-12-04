---
inclusion: fileMatch
fileMatchPattern: "**/packages/*/src/**"
---

# Límites de arquitectura — BioCore

Estas reglas mantienen separadas las capas del motor y el dominio. Aplican tanto al layout canónico de `bio-core` como al layout mínimo de `bio-template`.

## Dependencias permitidas

```
config / tipos compartidos
          ↑
Atoms → Molecules → Cells → Organisms → Orchestrator / Cortex
          ↑                                  ↑
          └────────── Infrastructure ────────┘
                     (Jev, DB, red)
```

- **Atoms** (`packages/*/src/atoms/`) son funciones puras. No importan molecules, cells, organisms, server, system ni infrastructure; no contienen estado mutable, `this`, timers, filesystem, red, base de datos ni logging con efectos secundarios.
- **Infrastructure** (`packages/*/src/infrastructure/`) contiene adaptadores con efectos: clientes de Jev, SQLite, scheduler, circuit breakers. Puede usar atoms, tipos, configuración y librerías externas. Los adaptadores de Jev viven en `infrastructure/jev/`; no se exportan como átomos.
- **Types** (`packages/*/src/types/`) contiene contratos compartidos. `providerTypes.ts` y `ReflexMolecule.ts` re-exportan por compatibilidad, pero las definiciones viven en `types/llm.ts` y `types/reflex.ts`.
- **Molecules** (`packages/*/src/molecules/`) encapsulan una capacidad de negocio o integración. Implementan `IMolecule` (`name`, `version`, `initialize()`, `dispose()`), gestionan sus propios recursos y no dependen de otra molecule. Pueden usar atoms, tipos, configuración y librerías externas.
- **Cells** (`packages/*/src/cells/`) son servidores MCP dinámicos. `CellServer` instancia y libera molecules, resuelve el registry y registra herramientas. No deben contener reglas de negocio, consultas de dominio ni decisiones de tenant.
- **Organisms** (`packages/*/src/organisms/`) controlan una cell como proceso hijo MCP. Coordinan conexión, estímulo e invocación de herramientas; no implementan operaciones de negocio ni duplican handlers de la cell.
- **Strategies** (`packages/*/src/system/strategies/`) implementan contratos de comportamiento intercambiables, como `IReflexExecutor`, `IHistoryManager` e `IPerfTracker`. Reciben colaboradores por inyección y no deben alcanzar directamente el transporte MCP o una cell concreta.
- **Server** (`packages/*/src/server/`) expone entradas HTTP/MCP y rutas. Valida boundaries con los esquemas existentes y delega en orquestador, servicios o estrategias; no es lugar para lógica de una molecule.
- **Config** (`packages/*/src/config/`) define registry, perfiles, agentes, validadores y adapters de logging. La configuración selecciona capacidades; no ejecuta operaciones de negocio.

## Límite core/dominio

- En `bio-core`, el motor genérico vive en `packages/core/src`; las extensiones de industria viven en otro paquete, por ejemplo `packages/restaurant/src/molecules/` en el repositorio bio-core. Ese paquete no existe en este template.
- En `bio-template`, el checkout mínimo concentra la extensión en `packages/core/src`: usa `molecules/ExampleMolecule.ts`, `config/domain-registry.json`, `config/domain-tools.json`, `config/domain-profile.ts`, `config/applicationProfiles.ts` y `config/profileRegistry.ts`. No inventes `packages/domain/` si no existe en el checkout.
- El código de dominio puede importar contratos y utilidades públicas de core; core no debe importar una molecule, perfil o agente específico del dominio. `profileRegistry.ts` arranca vacío; `applicationProfiles.ts` registra el perfil de dominio y fija el default en el arranque.
- El registry y el perfil deben describir la misma capacidad: el `type` de la cell, los nombres de tools y `allowedCells` deben coincidir. Las descripciones de tools de dominio van en `domain-tools.json`; las del motor, en `tools.json`.

## Regla de decisión

Antes de agregar código a una capa, pregunta: ¿es una transformación pura (atom), una capacidad con recursos (molecule), un adaptador con efectos (infrastructure), un adaptador MCP (cell), un controlador de proceso (organism), una política intercambiable (strategy), una entrada de transporte (server) o configuración? Si pertenece a otra categoría, muévelo en lugar de ampliar la capa equivocada.

## Estándares de código

Aplican a todo el código de `core` y al de cada vertical:

- **TypeScript estricto.** Sin `any`. Usa `unknown` y estrechamiento de tipos.
- **Zod en los bordes.** Valida argumentos de herramientas, respuestas de endpoints y respuestas de proveedores de LLM. Dentro de la lógica confía en los tipos ya validados.
- **Logs con Pino.** `createLogger("Componente")`. No uses `console.log` en `core`.
- **Errores tipados.** `BioCoreError` o una subclase (`MoleculeError`, `ToolExecutionError`, `ProviderError`). No lances `new Error` genérico en `core`.
- **ESM.** Los imports llevan extensión `.js`.
- **Nombres.** Moléculas en PascalCase con sufijo `Molecule`. Interfaces con prefijo `I`. Átomos en camelCase con verbo. Constantes en UPPER_SNAKE.
- **Funciones pequeñas.** Una responsabilidad por función. Los atoms no tienen efectos.
- **Sin código muerto.** Si algo queda sin uso, se elimina en el mismo cambio. No se deja comentado.
- **Pruebas por capa.** `packages/core/tests/<capa>/`. Cada cambio de seguridad trae pruebas de los casos negativos.
