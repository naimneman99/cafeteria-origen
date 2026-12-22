# Propuesta: Profundidad con fragmentos repetidos (falla 27)

## Why

La regla de profundidad vuelve a recorrer cada fragmento en cada uso. Si cada fragmento usa dos veces al siguiente, el trabajo se duplica en cada eslabón: la defensa contra consultas profundas se convierte en una forma de bloquear el servidor.

Medido en localhost llamando a la regla: con 16 fragmentos (631 bytes) tarda unos 60 ms, con 20 (791 bytes) unos 900 ms y con 22 (871 bytes) unos 3,5 s. La consulta entra en el límite de 100 KB y no necesita sesión, y mientras se valida el proceso no atiende a nadie más.

## What Changes

- `calcularProfundidadSeleccion` guarda el resultado de cada fragmento por nombre y lo recorre una sola vez por documento.
- La profundidad calculada no cambia: los niveles de un fragmento se siguen sumando donde se usa.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `limites-graphql`: se agrega el requisito de trabajo lineal con fragmentos (CA-5).

## Contrato SDL

El esquema (`src/graphql/schema.graphql`) no cambia. Consulta de ejemplo:

```graphql
query A { ...F0 ...F0 }
fragment F0 on Query { ...F1 ...F1 }
fragment F1 on Query { yo { id } }
```

## Errores (`extensions.code`)

No hay códigos nuevos: la regla sigue respondiendo `BAD_USER_INPUT` cuando se supera el límite.

## Impact

- `src/graphql/seguridad-limites.ts` (`reglaLimiteProfundidad`).
