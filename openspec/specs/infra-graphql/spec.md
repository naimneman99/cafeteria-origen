# Especificación Vigente: Infraestructura Apollo Server 4, Esquema SDL, Codegen y Entorno de Test en Memoria

- **Origen:** archivada desde `openspec/changes/infra-graphql/`
- **SDL:** `type Query { yo: Usuario } / type Mutation { resetear: Boolean!, sembrar: Boolean! } (solo NODE_ENV=test)`
- **Errores:** `BAD_USER_INPUT`, `UNAUTHENTICATED`, `FORBIDDEN`, `INTERNAL_SERVER_ERROR`, `BAD_REQUEST`

## Criterios de Aceptación Verificados

- **CA-1** (`tests/graphql-infra.test.ts`): Dado el servidor Express iniciado, cuando se envía una operación válida con nombre a POST /graphql, entonces responde HTTP 200 con el objeto data.
- **CA-2** (`tests/graphql-infra.test.ts`): Dada cualquier consulta o mutación enviada por GET /graphql, cuando llega al servidor, entonces responde HTTP 405 rechazando el método.
- **CA-3** (`tests/graphql-infra.test.ts`): Dada una petición POST /graphql con Content-Type text/plain sin cabecera preflight, cuando llega a Apollo, entonces csrfPrevention la bloquea.
- **CA-4** (`tests/graphql-infra.test.ts`): Dado un esquema Zod que falla, cuando se invoca validarConZod, entonces lanza GraphQLError con extensions.code = BAD_USER_INPUT y mensaje en español.
- **CA-5** (`tests/graphql-infra.test.ts`): Dado un resolver protegido con exigirRol, cuando no hay sesión devuelve UNAUTHENTICATED y cuando el rol es insuficiente devuelve FORBIDDEN.
- **CA-6** (`tests/graphql-infra.test.ts`): Dado un error inesperado con detalle SQL o stacktrace, cuando pasa por formatError, entonces devuelve Error interno del servidor con INTERNAL_SERVER_ERROR.
- **CA-7** (`tests/graphql-infra.test.ts`): Dadas las mutaciones resetear y sembrar, cuando NODE_ENV=test están activas y cuando NODE_ENV=production no existen en el esquema.
