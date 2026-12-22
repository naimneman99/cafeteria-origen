# AGENTS.md — Reglas y Contexto para Agentes de IA (Cafetería Origen)

## 1. Stack y Arquitectura
- **Runtime y lenguaje:** Node.js >= 20 con TypeScript (`"strict": true`, prohibido `any`, `@ts-ignore` y `@ts-expect-error`).
- **Servidor:** Express 4 + Apollo Server 4 (`@apollo/server`, `expressMiddleware`) + `graphql` 16 en `POST /graphql` (mutaciones prohibidas por `GET`).
- **Contrato y tipos:** `src/graphql/schema.graphql` es la única fuente de verdad; `npm run codegen` genera los tipos estrictos en `src/graphql/generated/types.ts`.
- **Capas:** resolvers delgados en `src/graphql/resolvers/` (validan entrada con Zod, verifican rol y delegan a `src/services/` y `src/graphql/loaders.ts` con DataLoader). La lógica de negocio (`calcularPrecio()`, totales, hash bcrypt) nunca se mueve a los resolvers.
- **Rutas REST conservadas:** únicamente `GET /api/salud` (healthcheck Docker), `POST /api/admin/imagenes` (subida segura de imágenes con validaciones de extensión, tamaño y firma mágica) y `GET /api/csrf-token` (token que exige esa subida).
- **Testing:** Vitest (`npm test` con PostgreSQL en memoria `pg-mem`, sin requerir Docker), `npm run test:seguridad`, `npm run check:security` y Playwright (`npm run test:e2e`).

## 2. Flujo Obligatorio SDD → TDD (OpenSpec)
Toda funcionalidad y cada corrección de seguridad (fallas 25 a 32) respeta estrictamente este orden de commits en su rama `feature/<nombre>`:
1. `spec(<tema>): ...` — especificación previa en `openspec/changes/<cambio>/` (`proposal.md`, `design.md`, `tasks.md` y `specs/<capacidad>/spec.md`) con criterios numerados `CA-1`, `CA-2`... en formato *Dado / Cuando / Entonces*, fragmento SDL y códigos `extensions.code`.
2. `test(<tema>): ...` — tests en **rojo** nombrando explícitamente cada criterio (`CA-1: ...`, `CA-2: ...`).
3. `feat(<tema>): ...` — implementación mínima que pone los tests en **verde** y archiva la especificación en `openspec/specs/`.
4. `refactor(<tema>): ...` — opcional, manteniendo todos los tests en verde.

> **Regla innegociable sobre tests:** el agente **no puede modificar un test para hacer que pase**. Si un test refleja un supuesto incorrecto, primero debe corregirse la especificación en `openspec/` en un commit propio (`spec:`), y recién después ajustar el test.

## 3. Reglas de Seguridad Invariantes
- **Inyección SQL:** todas las consultas en `src/services/` y `src/graphql/loaders.ts` usan parámetros posicionales (`$1, $2, ...`), nunca interpolación de cadenas.
- **Errores tipados (`extensions.code`):** usar únicamente `BAD_USER_INPUT`, `NOT_FOUND`, `UNAUTHENTICATED`, `FORBIDDEN`, `TOO_MANY_REQUESTS` e `INTERNAL_SERVER_ERROR`, más los códigos nativos de Apollo/Express `BAD_REQUEST` y `GRAPHQL_VALIDATION_FAILED`, que solo aparecen para peticiones o documentos mal formados (GET, JSON inválido, operación que no valida contra el esquema), con mensajes en español aptos para mostrar con `textContent`. `formatError` jamás expone stack traces, rutas internas ni errores crudos de SQL.
- **Autorización por operación y por campo:** verificar sesión y rol tanto en queries/mutaciones raíz como en resolvers de campos sensibles (`Mesa.pedidos`), impidiendo también que un administrador modifique su propio rol (`cambiarRol`).
- **Defensas GraphQL (fallas 25 a 32):** `csrfPrevention: true`, `introspection: false` y sugerencias desactivadas cuando `NODE_ENV=production`, límite de profundidad <= 6, límite de alias <= 5 y rate-limit contado por intento de login, límite de complejidad/costo y `limit` máximo en listas, batching <= 5 operaciones y límite de body JSON de `100kb` en `/graphql`.

## 4. Verificación y proceso (obligatorio antes de cada push)
- **Un solo comando:** `npm run verificar` corre `typecheck`, `test`, `test:seguridad`, `check:security`, `spec:validate` (`openspec validate --all --strict`) y `check:trazabilidad`. Si algo da rojo, no se pushea.
- **Trazabilidad:** cada escenario `#### Scenario: CA-N` de la spec tiene una tarea en `tasks.md` que nombra su archivo de test, y ese archivo tiene un test cuyo nombre empieza con `CA-N:`. Lo controla `npm run check:trazabilidad`.
- **Formato OpenSpec:** los escenarios usan `**GIVEN**`/`**WHEN**`/`**THEN**` con el *Dado / Cuando / Entonces* en castellano al lado, y cada requisito tiene una línea con `MUST`. El commit `feat` archiva con `npx openspec archive <cambio> --yes` (nunca se copia a mano a `openspec/specs/`).
- **Spec aprobada antes del código:** el commit `test` recién se hace cuando el PR en borrador tiene una review o comentario «Spec aprobada» de otro integrante. El agente no avanza sin esa aprobación.
- **Rojo real:** el commit `test` tiene que fallar por la aserción del criterio (no por un import roto). Si un test da verde antes de implementar, el criterio no está probando nada nuevo: se revisa la spec.
- **Tests del front:** se prueban con happy-dom cargando el HTML real y reemplazando `fetch`; se verifica lo que el front envía y muestra, no texto del código fuente (salvo las reglas estáticas: sin `fetch` fuera de `graphql.js` y sin `innerHTML`).
- **Merge:** lo hace quien revisa, nunca el autor, con «Create a merge commit».
