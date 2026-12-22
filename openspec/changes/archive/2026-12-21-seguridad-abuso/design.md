# Diseño: Abuso de GraphQL (fallas 26, 28, 29 y 30)

## Context

La rama 01 dejó los conectores en `servidor.ts` (`validationRules`, `validarBatchingHttp`) y la 09 el contador de intentos.

## Goals / Non-Goals

**Goals:**

- Una petición cuesta lo mismo que la suma de sus partes, con tope.
- Autorización en el resolver del campo sensible.

**Non-Goals:**

- Persisted queries.

## Casos de error

| Caso | `extensions.code` | Criterio |
| --- | --- | --- |
| Más de 5 alias o más de 5 intentos fallidos | `TOO_MANY_REQUESTS` | CA-1 |
| Costo mayor a 120 | `TOO_MANY_REQUESTS` | CA-2 |
| `limit` mayor a 50 | `BAD_USER_INPUT` | CA-2 |
| Batch de más de 5 operaciones | `TOO_MANY_REQUESTS (HTTP 429)` | CA-3 |
| `Mesa.pedidos` sin rol de personal | `UNAUTHENTICATED / FORBIDDEN` | CA-4 |

## Decisions

### Reglas de validación

- `reglaLimitesAliasYCosto`: cuenta alias por operación y suma un costo con peso 8 para las listas (multiplicado por sus hijos).

### Batching

- `validarBatchingHttp` antes de Apollo: si el body es un arreglo de más de 5, se responde sin ejecutar.
- El rechazo usa HTTP 429 (no 400) para que el status coincida con `TOO_MANY_REQUESTS`; se ajusta `res.status` en `servidor.ts`.

### Autorización por campo

- `verificarAccesoCampoMesa` en `Mesa.pedidos`; la query raíz `pedido(id)` sigue siendo pública.

### Validación con Zod

- `resolverLimitePaginacion` valida `limit` entero de 1 a 50.

## Risks / Trade-offs

- Alias de `login`: como `login` devuelve `Usuario!`, el primer intento fallido corta la ejecución del resto; el contador igual se cuenta por intento.
- Costo estimado: el peso es una aproximación; un test fija el tope con consultas reales del front.
- Falla 30: sin el control por campo, `pedido { mesa { pedidos } }` expone los pedidos de otros clientes.
