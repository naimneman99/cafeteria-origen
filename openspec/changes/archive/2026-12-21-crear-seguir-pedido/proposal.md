# Propuesta: Crear y seguir pedidos

## Why

Mostrar un pedido en REST requería una llamada por el pedido, otra por cada producto y otra por la mesa. Con GraphQL el cliente crea el pedido y recibe en una sola respuesta los campos que necesita.

## What Changes

- Mutación `crearPedido(input)` con validación de 1 a 20 ítems y cantidades de 1 a 20.
- Query pública `pedido(id)` y resolvers de campo `Pedido.items`, `Pedido.mesa`, `ItemPedido.producto`.

## Capabilities

### New Capabilities

- `pedidos`: alta de pedidos con validación de ítems y seguimiento público por id.

### Modified Capabilities

Ninguna.

## Contrato SDL

Fragmento del esquema (`src/graphql/schema.graphql`) que agrega o usa este cambio:

```graphql
input ItemPedidoInput { productoId: ID!  cantidad: Int! }
input NuevoPedidoInput { mesaId: Int  items: [ItemPedidoInput!]! }

type Query { pedido(id: ID!): Pedido }
type Mutation { crearPedido(input: NuevoPedidoInput!): Pedido! }

type Pedido { id: ID!  mesa: Mesa  estado: EstadoPedido!  items: [ItemPedido!]!  total: Int!  creadoEn: String! }
```

## Impact

- `src/graphql/resolvers/pedidos.resolver.ts`, `src/services/pedidos.service.ts`.
