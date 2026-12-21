# Propuesta: Sesión con cookie: login, logout y yo

## Why

El TP4 ya endureció la sesión (cookie HttpOnly y SameSite, id aleatorio, mensaje único de error). GraphQL tiene que reutilizarla, no inventar otra.

## What Changes

- Mutaciones `login` y `logout` sobre `middleware/sesion.ts`.
- Query `yo`.
- Rate limit contado por intento de login (base para la falla 26, rama 13).

## Capabilities

### New Capabilities

- `sesion`: inicio y cierre de sesión con la cookie del TP4 y consulta del usuario actual.

### Modified Capabilities

Ninguna.

## Contrato SDL

Fragmento del esquema (`src/graphql/schema.graphql`) que agrega o usa este cambio:

```graphql
type Usuario { id: ID!  usuario: String!  rol: Rol! }

type Query { yo: Usuario }
type Mutation {
  login(usuario: String!, contrasena: String!): Usuario!
  logout: Boolean!
}
```

## Impact

- `src/graphql/resolvers/sesion.resolver.ts`, `src/services/usuarios.service.ts`.
