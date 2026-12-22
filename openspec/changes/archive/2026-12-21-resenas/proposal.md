# Propuesta: Reseñas con sesión

## Why

En el TP4 las reseñas eran anónimas y fueron la puerta de la falla 6 (XSS almacenado). La consigna exige sesión, valida el texto y guarda el texto tal cual para escaparlo al mostrarlo.

## What Changes

- Query `resenas(limit)` pública, con la reseña más nueva primero.
- Mutación `crearResena(texto, puntaje)` con sesión; el autor sale de la sesión.

## Capabilities

### New Capabilities

- `resenas`: listado público de reseñas y alta reservada a usuarios con sesión.

### Modified Capabilities

Ninguna.

## Contrato SDL

Fragmento del esquema (`src/graphql/schema.graphql`) que agrega o usa este cambio:

```graphql
type Resena { id: ID!  autor: String!  texto: String!  puntaje: Int!  creadaEn: String! }

type Query { resenas(limit: Int): [Resena!]! }
type Mutation { crearResena(texto: String!, puntaje: Int!): Resena! }   # usuario logueado
```

## Impact

- `src/graphql/resolvers/resenas.resolver.ts`, `src/services/comentarios.service.ts`.
