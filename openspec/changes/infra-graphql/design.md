# Diseño: Infraestructura GraphQL: Apollo Server 4 en POST /graphql

## Context

El TP4 dejó un Express con sesión por cookie, cabeceras de seguridad y servicios en `src/services/`. GraphQL tiene que ser otra puerta al mismo dominio: no se reescriben servicios ni reglas de negocio.

## Goals / Non-Goals

**Goals:**

- Un único endpoint con `csrfPrevention` activado.
- Errores esperados que nunca terminan como `INTERNAL_SERVER_ERROR`.
- `npm test` sin Docker.

**Non-Goals:**

- Implementar las funcionalidades (lo hacen las ramas 02 a 13).
- Paginación y límites de costo (ramas 07 y 13).

## Casos de error

| Caso | `extensions.code` | Criterio |
| --- | --- | --- |
| Mutación o consulta por GET | `BAD_REQUEST (HTTP 405)` | CA-2 |
| Petición simple `text/plain` sin cabecera de preflight | `BAD_REQUEST (HTTP 4xx, csrfPrevention)` | CA-3 |
| Entrada que no cumple el esquema Zod | `BAD_USER_INPUT` | CA-4 |
| Operación protegida sin sesión | `UNAUTHENTICATED` | CA-5 |
| Sesión con rol insuficiente | `FORBIDDEN` | CA-5 |
| Error no previsto (SQL, stack) | `INTERNAL_SERVER_ERROR` | CA-6 |

## Decisions

### Resolvers

- Un archivo por tipo en `src/graphql/resolvers/`; `index.ts` los combina y suma `resetear`/`sembrar` solo en test.

### Servicios

- Se reutilizan los de `src/services/` del TP4; los resolvers solo validan, controlan el rol y delegan.

### Contexto y loaders

- `contexto.ts` lee el usuario de la sesión del TP4 y crea loaders nuevos por petición (`loaders.ts`).

### Validación con Zod

- `validarConZod(esquema, datos)` convierte el primer issue de Zod en `BAD_USER_INPUT` con mensaje en castellano.

## Risks / Trade-offs

- Inyección SQL (fallas 1–4 del TP4): todo argumento llega como variable GraphQL y cada servicio lo pasa como parámetro posicional (`$1`, `$2`), nunca concatenado.
- Exposición de información (fallas 21–22): `formatError` reemplaza cualquier error no previsto por un mensaje genérico, sin stack ni SQL.
- CSRF (falla 8): `csrfPrevention: true` más la cookie `SameSite`.
