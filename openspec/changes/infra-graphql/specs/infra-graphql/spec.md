# Especificación: Infraestructura Apollo Server 4, Esquema SDL, Codegen y Entorno de Test en Memoria

## Criterios de Aceptación (Dado / Cuando / Entonces)

### CA-1
- **Escenario:** Dado el servidor Express iniciado, cuando se envía una operación válida con nombre a POST /graphql, entonces responde HTTP 200 con el objeto data.
- **Test asociado:** `tests/graphql-infra.test.ts`

### CA-2
- **Escenario:** Dada cualquier consulta o mutación enviada por GET /graphql, cuando llega al servidor, entonces responde HTTP 405 rechazando el método.
- **Test asociado:** `tests/graphql-infra.test.ts`

### CA-3
- **Escenario:** Dada una petición POST /graphql con Content-Type text/plain sin cabecera preflight, cuando llega a Apollo, entonces csrfPrevention la bloquea.
- **Test asociado:** `tests/graphql-infra.test.ts`

### CA-4
- **Escenario:** Dado un esquema Zod que falla, cuando se invoca validarConZod, entonces lanza GraphQLError con extensions.code = BAD_USER_INPUT y mensaje en español.
- **Test asociado:** `tests/graphql-infra.test.ts`

### CA-5
- **Escenario:** Dado un resolver protegido con exigirRol, cuando no hay sesión devuelve UNAUTHENTICATED y cuando el rol es insuficiente devuelve FORBIDDEN.
- **Test asociado:** `tests/graphql-infra.test.ts`

### CA-6
- **Escenario:** Dado un error inesperado con detalle SQL o stacktrace, cuando pasa por formatError, entonces devuelve Error interno del servidor con INTERNAL_SERVER_ERROR.
- **Test asociado:** `tests/graphql-infra.test.ts`

### CA-7
- **Escenario:** Dadas las mutaciones resetear y sembrar, cuando NODE_ENV=test están activas y cuando NODE_ENV=production no existen en el esquema.
- **Test asociado:** `tests/graphql-infra.test.ts`
