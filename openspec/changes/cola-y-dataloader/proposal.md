# Propuesta: Cola de Pedidos, Máquina de Estados y DataLoader sin N+1 (Funcionalidades 6 y 10)

## Motivación
Restringir la gestión de la cola de pedidos al personal autorizado garantizando transiciones de estado válidas y eliminando el problema N+1 al hidratar mesas, ítems y productos.

## Fragmento SDL involucrado
```graphql
Query.pedidos(mesaId: Int, estado: EstadoPedido, limit: Int): [Pedido!]! / Mutation.cambiarEstadoPedido(id: ID!, estado: EstadoPedido!): Pedido! / Mesa.pedidos
```

## Códigos de error (`extensions.code`)
- `UNAUTHENTICATED`
- `FORBIDDEN`
- `BAD_USER_INPUT`
- `NOT_FOUND`
