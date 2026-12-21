# Propuesta: Cola de la barra, transiciones de estado y DataLoader

## Why

La barista necesita ver los pedidos pendientes con sus ítems y mesa, y avanzarlos. Pedir 20 pedidos con sus productos no puede disparar una consulta SQL por ítem.

## What Changes

- Query `pedidos(mesaId, estado, limit)` reservada al personal.
- Mutación `cambiarEstadoPedido` con la máquina de estados de la consigna.
- DataLoader para productos, mesas, ítems y pedidos por mesa.

## Capabilities

### New Capabilities

- `cola-barra`: consulta de pedidos por estado para el personal, cambios de estado válidos y resolución sin N+1.

### Modified Capabilities

Ninguna.

## Contrato SDL

Fragmento del esquema (`src/graphql/schema.graphql`) que agrega o usa este cambio:

```graphql
enum EstadoPedido { PENDIENTE EN_PREPARACION LISTO ENTREGADO CANCELADO }

type Query { pedidos(mesaId: Int, estado: EstadoPedido, limit: Int): [Pedido!]! }   # BARISTA, MOZO, ADMIN
type Mutation { cambiarEstadoPedido(id: ID!, estado: EstadoPedido!): Pedido! }     # BARISTA, ADMIN
type Mesa { id: ID!  numero: Int!  pedidos(estado: EstadoPedido, limit: Int): [Pedido!]! }
```

## Impact

- `src/graphql/resolvers/cola.resolver.ts`, `src/graphql/loaders.ts`, `src/services/pedidos.service.ts`.
