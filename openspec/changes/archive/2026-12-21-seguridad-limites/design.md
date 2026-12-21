# Diseño: Límites de GraphQL en producción (fallas 25, 27, 31 y 32)

## Context

La rama `infra-graphql` dejó en `servidor.ts` los conectores `validationRules`, `formatError`, `introspection` y el parser JSON de `/graphql`. En `develop` sus reglas son stubs (`MAX_PROFUNDIDAD_GRAPHQL = 99`, `LIMITE_BODY_GRAPHQL = '5mb'`, introspección siempre `true`, sugerencias sin tocar). Este cambio implementa las reglas sin tocar los resolvers.

## Goals / Non-Goals

**Goals:**

- Rechazar antes de ejecutar resolvers.
- Producción y desarrollo se diferencian solo por `NODE_ENV` y solo en introspección y sugerencias (CA-1 y CA-3); profundidad y tamaño de body valen en todos los entornos.

**Non-Goals:**

- Alias, costo, batching y autorización por campo (fallas 26 a 30, cambio `seguridad-abuso`).
- Landing page y `GET /graphql`: ya resueltos en `servidor.ts` y cubiertos por `api-graphql-base`.
- Traducir al castellano los mensajes nativos de graphql-js y Apollo (ver Riesgos).

## Casos de error

| Caso | HTTP | `extensions.code` | `data` | Criterio |
| --- | --- | --- | --- | --- |
| Introspección (`__schema`/`__type`) con `NODE_ENV=production` | 400 | `GRAPHQL_VALIDATION_FAILED` | ausente | CA-1 |
| Profundidad mayor a 6 | 400 | `BAD_USER_INPUT` | ausente | CA-2 |
| Campo mal escrito con `NODE_ENV=production` | 400 | `GRAPHQL_VALIDATION_FAILED` | ausente | CA-3 |
| Body mayor a 100 KB | 413 | `BAD_USER_INPUT` | `null` | CA-4 |

`GRAPHQL_VALIDATION_FAILED` y `BAD_REQUEST` son los códigos nativos que AGENTS.md §3 admite para documentos que no validan contra el esquema; los otros dos códigos son los tipados del proyecto.

## Decisions

### Reglas de validación

- `reglaLimiteProfundidad(6)` recorre el AST de cada operación, incluidos fragmentos e inline fragments (con protección contra ciclos de fragmentos), e ignora los campos `__*` y todo lo que cuelga de ellos.
- **Cómo se mide la profundidad:** cada campo cuenta un nivel, también las hojas escalares. `{ pedido { id } }` tiene profundidad 2. La consulta de CA-2 tiene 8 niveles (`pedido`, `mesa`, `pedidos`, `mesa`, `pedidos`, `mesa`, `pedidos`, `id`); `pedido { mesa { pedidos { mesa { pedidos { id } } } } }` tiene 6 y se acepta.
- Mensaje: «La consulta supera la profundidad máxima permitida (6).» con `extensions.code = BAD_USER_INPUT`.

### Introspección

- `introspeccionHabilitada(nodeEnv)` devuelve `false` solo con `production`; Apollo rechaza `__schema` y `__type` en validación con su mensaje nativo (en inglés). `__typename` sigue permitido.

### formatError

- `limpiarSugerenciasEsquema` quita «Did you mean …?» solo con `NODE_ENV=production`; en `development` y `test` el mensaje queda intacto. Se aplica a los errores con código nativo de Apollo (`GRAPHQL_VALIDATION_FAILED`), por lo que `Cannot query field "cambiarRo" on type "Mutation".` queda sin la pista `cambiarRol`.

### Body

- `express.json({ limit: '100kb' })` propio de `/graphql`, registrado antes del parser global de 1 MB de `app.ts` (que sigue rigiendo para REST). El 413 se responde con el formato de errores de GraphQL y `BAD_USER_INPUT`. El límite aplica en todos los entornos.

### Validación con Zod

- No aplica: son reglas del documento, no de la entrada.

## Risks / Trade-offs

- Falsos positivos: el front todavía no consulta GraphQL (migra en otras ramas), así que no hay consultas reales que medir. La consulta legítima más profunda prevista, `pedidos → items → producto → nombre`, tiene 4 niveles; 6 deja margen.
- Limpiar sugerencias por texto depende del mensaje de graphql-js 16; el test de CA-3 lo fija.
- Los mensajes de `GRAPHQL_VALIDATION_FAILED` (incluido el de introspección) son los nativos en inglés y no se traducen: AGENTS.md §3 los admite como nativos y solo aparecen ante documentos mal formados.
- La profundidad se evalúa por operación, no por la suma de operaciones de un lote; el tope de batching es otro cambio.
