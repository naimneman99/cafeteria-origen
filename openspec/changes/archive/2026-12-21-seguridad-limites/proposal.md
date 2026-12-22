# Propuesta: Límites de GraphQL en producción (fallas 25, 27, 31 y 32)

## Why

GraphQL trae fallas propias que REST no tenía: el esquema completo es descargable, las relaciones permiten consultas de profundidad arbitraria, los mensajes de validación sugieren nombres ocultos y un documento enorme satura el parser. Antes de la corrección se observó en `develop` (con `NODE_ENV=production` donde corresponde): `__schema` devolvía los 28 tipos a un anónimo, una consulta Pedido→Mesa→Pedidos→Mesa→Pedidos→Mesa→Pedidos se ejecutaba entera, `cambiarRo` sugería `cambiarRol` y un body de ~200 KB devolvía HTTP 200.

## What Changes

- Introspección cerrada (`introspection: false`) cuando `NODE_ENV=production` (falla 25). La landing page ya está desactivada en producción y `GET /graphql` ya responde 405 (`api-graphql-base`); este cambio no las toca.
- Regla de validación de profundidad máxima 6, en todos los entornos (falla 27).
- Sugerencias «Did you mean» removidas de los mensajes solo con `NODE_ENV=production` (falla 31).
- Body de `POST /graphql` limitado a 100 KB (102 400 bytes), en todos los entornos (falla 32). El rechazo ya existe en `servidor.ts` con su 413; lo que cambia es la constante, hoy `5mb`.

## Capabilities

### New Capabilities

- `limites-graphql`: introspección, profundidad, sugerencias y tamaño del body.

### Modified Capabilities

Ninguna.

## Contrato SDL

El esquema (`src/graphql/schema.graphql`) no cambia. La consulta de ejemplo recorre las relaciones cíclicas `Pedido.mesa` y `Mesa.pedidos`, y queda rechazada por tener 8 niveles de campos (7 de relaciones más la hoja `id`):

```graphql
query Profunda {
  pedido(id: "1") { mesa { pedidos { mesa { pedidos { mesa { pedidos { id } } } } } } }
}
```

## Errores (`extensions.code`)

Todos están en la lista de AGENTS.md §3.

| Criterio | HTTP | `extensions.code` | Depende de `NODE_ENV` |
| --- | --- | --- | --- |
| CA-1 introspección | 400 | `GRAPHQL_VALIDATION_FAILED` (nativo de Apollo) | Sí: solo `production` |
| CA-2 profundidad | 400 | `BAD_USER_INPUT` | No |
| CA-3 sugerencias | 400 | `GRAPHQL_VALIDATION_FAILED` (nativo de Apollo) | Sí: solo `production` |
| CA-4 body grande | 413 | `BAD_USER_INPUT` | No |

## Impact

- `src/graphql/seguridad-limites.ts` (regla de profundidad, `introspeccionHabilitada`, `limpiarSugerenciasEsquema`, constantes `MAX_PROFUNDIDAD_GRAPHQL = 6` y `LIMITE_BODY_GRAPHQL = '100kb'`).
- `src/graphql/seguridad.ts` y `src/graphql/servidor.ts` ya conectan esas piezas (rama `infra-graphql`) y no se modifican.
- No se tocan los resolvers ni el esquema.
