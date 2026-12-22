# Propuesta: Alias y costo con fragmentos repetidos (falla 28)

## Why

La regla de alias y costo vuelve a recorrer cada fragmento en cada uso. Si cada fragmento usa dos veces al siguiente, el trabajo se duplica en cada eslabón: la operación termina rechazada por costo, pero después de bloquear el servidor.

Medido en localhost llamando a la regla: con 16 fragmentos (631 bytes) tarda unos 60 ms, con 20 (791 bytes) unos 900 ms y con 22 (871 bytes) unos 3,5 s. La consulta entra en el límite de 100 KB y no necesita sesión, y mientras se valida el proceso no atiende a nadie más.

## What Changes

- `analizarOperacionAst` guarda el resultado de cada fragmento por nombre y lo recorre una sola vez por documento.
- El costo y los alias calculados no cambian: cada uso de un fragmento sigue sumando completo.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `abuso-graphql`: se agrega el requisito de trabajo lineal con fragmentos (CA-5).

## Contrato SDL

El esquema (`src/graphql/schema.graphql`) no cambia. Consulta de ejemplo:

```graphql
query A { ...F0 ...F0 }
fragment F0 on Query { ...F1 ...F1 }
fragment F1 on Query { yo { id } }
```

## Errores (`extensions.code`)

No hay códigos nuevos: la regla sigue respondiendo `TOO_MANY_REQUESTS` cuando se supera el límite.

## Impact

- `src/graphql/seguridad-abuso.ts` (`reglaLimitesAliasYCosto`).
