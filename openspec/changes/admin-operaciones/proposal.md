# Propuesta: Operaciones de administración

## Why

El panel del TP4 tenía rutas REST de administración que fueron la puerta de las fallas 18 a 20. En GraphQL cada una pasa a ser un campo controlado por rol en su propio resolver.

## What Changes

- Query `usuarios` y `reportePorOrigen(desde, hasta)`.
- Mutaciones `cambiarRol` (sin cambiar el propio) y `probarConexion` (lista blanca, sin shell).
- Fechas validadas: una fecha inexistente es `BAD_USER_INPUT`, nunca un error interno.

## Capabilities

### New Capabilities

- `administracion`: usuarios, cambio de rol, reporte por origen y prueba de conexión, reservados a ADMIN.

### Modified Capabilities

Ninguna.

## Contrato SDL

Fragmento del esquema (`src/graphql/schema.graphql`) que agrega o usa este cambio:

```graphql
type ReporteOrigen { origen: String!  unidades: Int!  facturado: Int! }

type Query {
  reportePorOrigen(desde: String, hasta: String): [ReporteOrigen!]!   # ADMIN
  usuarios: [Usuario!]!                                                # ADMIN
}
type Mutation {
  cambiarRol(usuarioId: ID!, rol: Rol!): Usuario!                      # ADMIN
  probarConexion(host: String!): Boolean!                              # ADMIN
}
```

## Impact

- `src/graphql/resolvers/admin.resolver.ts`, `src/services/reportes.service.ts`, `src/services/conexion.service.ts`, `src/services/usuarios.service.ts`.
